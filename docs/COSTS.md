# Shots costs

Checked 2026-11-28. Tags: **LP** = list price as seen in search-result summaries, with source number; **E** = my estimate. The provider and Convex pages could not be opened (openai.com, azure.microsoft.com, convex.dev are blocked here), so every price comes from search summaries and third-party pages. Re-check them before relying on any.

## Prices

**Model.** Code default is `gpt-6.1-terra` (`convex/lib/openai.ts`); Ryan's Azure resource may use another deployment name.
- gpt-6.1-terra: **$1.00 in / $5.00 out per 1M tokens, cached input $0.05** (LP [1], third-party trackers, launched 2026-10-26). OpenAI's own pricing page snippet shows **$0.50 / $2.50** for the same name [2]. The two disagree; I use $1 / $5 (the higher) and show the halved figure where it matters.
- Azure price for this deployment: not found. The Azure pricing pages came back with blank "$-" cells [3]. Check Ryan's Azure portal.
- Closest public models: gpt-6.1-sol, $2 / $10 per [1] ($1 / $5 per [2]).
- Images: the code sends `detail: "auto"` (`convex/extract.ts`, `callVision`). OpenAI's calculator [4] counts 32 px patches, with a 1.2x multiplier in its example (not confirmed for Terra). A 590x1280 image is 19 x 40 = 760 patches, so about 760-910 tokens (E: 912). The iPhone path (`prepareForUpload`) caps width at 1080 with no height cap, so a 1080x2337 image is about 2,500 patches, about 3,000 tokens: about 4,350 input tokens and $0.0061 a read, roughly 1.5x the read cost.

**Convex** (third-party summaries [5][6]; official page unreadable): free plan includes 1M function calls, 0.5 GB database, 1 GB file storage, 1 GB bandwidth, 20 GB-hours action compute per month. Convex's docs say that over a hard limit the deployment is disabled and calls return an error, until the window rolls over or the limit is raised [6]. This is what happened at the hackathon. Starter is described as pay-as-you-go beyond the free amounts (about $2.20 per extra 1M calls, $0.22/GB database, $0.033/GB files [5]); Professional is $25 per member per month with 25M calls, 50 GB database, 100 GB files [5]. Sources conflict on which tier owns which number; confirm in the dashboard.

**Static hosting.** GitHub Pages: site up to 1 GB, 100 GB/month soft bandwidth, 10 builds/hour soft (does not apply to a custom Actions workflow such as `web.yml`) [7]. Vercel Hobby: 100 GB fast data transfer, 1M edge requests, 10 GB fast origin transfer per month, non-commercial use only [8]. Far below both.

## Per unit

| Item | Arithmetic | Result |
|---|---|---|
| Read, input (E) | prompt 4.0k chars ≈ 1,100 + schema 965 chars ≈ 250 + image 912 | ≈ 2,300 tokens |
| Read, output (E) | text, title, summary, dates, todos; assumes little hidden reasoning | ≈ 350 tokens |
| **One read** | 2,300 x $1/1M + 350 x $5/1M = $0.0023 + $0.00175 | **≈ $0.004** (LP x E) |
| Ask, typical (E) | system 220 + 3 recent x 190 + 8 hits x 190 + 50 short briefs x 40 + question 110 ≈ 4,400 in; 80 out | 0.0044 + 0.0004 ≈ **$0.005** |
| Ask, worst (E) | no search hits: all 50 briefs with full 600-char text, 50 x 190 ≈ 9,500; ≈ 10,400 in | ≈ **$0.011** |
| Storage per screenshot (E) | image 30-150 KB (use 100); database about 7 KB with text and search indexes | ≈ 107 KB |

## Per month (30 days)

Light: 150 first, then 5 reads a week (22 a month), 3 questions a week (13). Heavy: 150, then 20 a day (730 in month one), 3 questions a day (90). Costs at $1 / $5; halve them if $0.50 / $2.50 is right.

| Scenario | Reads | Asks | Model cost | Files |
|---|---|---|---|---|
| 10 light, month 1 (steady) | 1,720 | 130 | $7.5 ($1.5) | 172 MB |
| 100 light, month 1 (steady) | 17,200 | 1,300 | $75 ($15) | 1.7 GB |
| 10 heavy | 7,300 | 900 | $34 | 730 MB |
| 100 heavy, wanted 73,000 reads; global cap allows 30,000 | 30,000 | 9,000 | 30,000 x $0.004 + 9,000 x $0.005 = $165 | 3.0 GB |
| Worst case: every global cap hit every day | 30,000 | 60,000 (2,000 a day) | reads $120 + asks $300-660 + album sorts about $210 = **about $630-990** (half at the lower price) | 3.0 GB |

Album sorts are text-only calls (E: 25 screenshots x about 120 tokens + 200 ≈ 3,200 in, 50 out ≈ $0.0035 each). A sort makes one call per 25 screenshots, and `SHOTS_GLOBAL_DAILY_ALBUM_SORTS` (100) caps sorts for everyone, so at most about 2,000 calls a day if every sort covers 500 screenshots. Asks dominate the worst case: lowering `SHOTS_GLOBAL_DAILY_QUESTIONS` to 300 brings asks to $45-100 a month.

## Where the Convex free tier ends

My estimates for the third-party limits above: function calls about 10 per read, 6 per ask, plus 1,000 (light) or 5,000 (heavy) per friend for browsing; action compute 0.5 GB x 8 s = 0.0011 GB-hours per read.

| Scenario | Calls | Files 1 GB | Action 20 GB-h | Verdict |
|---|---|---|---|---|
| 10 light | ≈ 28k | 0.17 GB | 1.9 | Inside the free tier |
| 100 light | ≈ 280k | **1.7 GB, over** | 19 (borderline) | Files end it in month 1, at about 10,000 screenshots |
| 10 heavy | ≈ 130k | 0.73 GB (over at 150 KB each) | 8 | Inside, barely |
| 100 heavy / worst case | ≈ 0.85-1M | **3 GB, over** | **33, over** | Ends in about 10 days at 1,000 reads a day |

Image bandwidth (E, 20 MB per light friend a month, 300 MB per heavy) also passes 1 GB at 100 light and 10 heavy. The database (0.5 GB) is not the limit. Model cost is the larger bill from about 30 friends up.

## Sources
[1] https://pricepertoken.com/pricing-page/model/openai-gpt-6.1-terra
[2] https://developers.openai.com/api/docs/pricing?no_head=1
[3] https://azure.microsoft.com/pricing/details/azure-openai/
[4] https://developers.openai.com/api/docs/guides/image-cost-calculator
[5] https://www.convex.dev/pricing
[6] https://docs.convex.dev/production/usage-limits
[7] https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
[8] https://vercel.com/docs/plans/hobby
