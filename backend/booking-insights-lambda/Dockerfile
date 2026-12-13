FROM public.ecr.aws/lambda/nodejs:22
COPY backend/booking-insights-lambda/index.mjs ${LAMBDA_TASK_ROOT}/index.mjs
CMD ["index.handler"]
