import { Injectable } from "@nestjs/common";
import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import type { BookingEvent } from "./booking-event.consumer";
import type { BookingInsights } from "./booking-event.entity";

function isBookingInsights(value: unknown): value is BookingInsights {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<BookingInsights>;
  return (
    typeof result.eventId === "string" &&
    typeof result.durationMinutes === "number" &&
    typeof result.daysUntilBooking === "number" &&
    (result.timeBand === "morning" ||
      result.timeBand === "afternoon" ||
      result.timeBand === "evening")
  );
}

@Injectable()
export class BookingInsightsInvoker {
  private readonly invokeUrl = process.env.LAMBDA_INVOKE_URL;
  private readonly functionName = process.env.LAMBDA_FUNCTION_NAME;
  private readonly lambda =
    !this.invokeUrl && this.functionName
      ? new LambdaClient({ region: process.env.AWS_REGION ?? "us-east-1" })
      : undefined;

  async invoke(event: BookingEvent): Promise<BookingInsights> {
    let result: unknown;
    if (this.invokeUrl) {
      const response = await fetch(this.invokeUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(event),
      });
      if (!response.ok) {
        throw new Error(
          `Booking insights Lambda returned HTTP ${response.status}.`,
        );
      }
      result = await response.json();
    } else {
      if (!this.lambda || !this.functionName) {
        throw new Error("Configure LAMBDA_INVOKE_URL or LAMBDA_FUNCTION_NAME.");
      }
      const response = await this.lambda.send(
        new InvokeCommand({
          FunctionName: this.functionName,
          InvocationType: "RequestResponse",
          Payload: Buffer.from(JSON.stringify(event)),
        }),
      );
      if (response.FunctionError) {
        throw new Error(
          `Booking insights Lambda failed: ${response.FunctionError} ${response.Payload?.toString() ?? ""}`,
        );
      }
      if (!response.Payload) {
        throw new Error("Booking insights Lambda returned an empty payload.");
      }
      result = JSON.parse(Buffer.from(response.Payload).toString("utf8"));
    }

    if (!isBookingInsights(result) || result.eventId !== event.eventId) {
      throw new Error("Booking insights Lambda returned an invalid response.");
    }
    return result;
  }
}
