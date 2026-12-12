import {
  IsDateString,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  resourceId!: string;

  @IsDateString()
  date!: string;

  @Matches(/^\d{2}:\d{2}$/)
  startTime!: string;

  @Matches(/^\d{2}:\d{2}$/)
  endTime!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(500)
  purpose!: string;
}

export class UpdateBookingDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsDateString()
  date?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Matches(/^\d{2}:\d{2}$/)
  startTime?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Matches(/^\d{2}:\d{2}$/)
  endTime?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  purpose?: string;
}
