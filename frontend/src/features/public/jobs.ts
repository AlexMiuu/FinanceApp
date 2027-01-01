import type { JobKey } from "@/domain"
import type { CopyKey } from "./i18n"

/** The colour of each job: a square, a swatch, a bar segment. Always shown beside its name. */
export const JOB_FILL: Record<JobKey, string> = {
  home: "bg-job-home",
  food: "bg-block-ok",
  transport: "bg-ink",
  fun: "ar-hatch-fun",
  savings: "bg-brass",
}

export const JOB_COPY: Record<JobKey, CopyKey> = {
  home: "job.home",
  food: "job.food",
  transport: "job.transport",
  fun: "job.fun",
  savings: "job.savings",
}
