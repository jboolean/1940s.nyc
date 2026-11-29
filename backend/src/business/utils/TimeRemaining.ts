import type { Context } from 'aws-lambda';

// Left at the end of a run so the last item's outcome is recorded before the Lambda stops.
const SAFETY_MARGIN_MS = 20_000;

// The time a piece of work has left before it has to stop.
export default class TimeRemaining {
  private readonly endsAt: number;

  private constructor(endsAt: number) {
    this.endsAt = endsAt;
  }

  // Without a Lambda context, as when run locally, there is no limit.
  static forLambda(
    context?: Pick<Context, 'getRemainingTimeInMillis'>
  ): TimeRemaining {
    return context
      ? TimeRemaining.of(context.getRemainingTimeInMillis() - SAFETY_MARGIN_MS)
      : TimeRemaining.unlimited();
  }

  static of(ms: number): TimeRemaining {
    return new TimeRemaining(Date.now() + ms);
  }

  static unlimited(): TimeRemaining {
    return new TimeRemaining(Infinity);
  }

  // The same time, less what is held back for work that comes after.
  reserving(ms: number): TimeRemaining {
    return new TimeRemaining(this.endsAt - ms);
  }

  remainingMs(): number {
    return this.endsAt - Date.now();
  }

  hasTimeFor(ms: number): boolean {
    return this.remainingMs() >= ms;
  }
}
