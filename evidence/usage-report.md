# Usage report: final-03

Measured by the local proxy (`proxy-usage.jsonl` in this folder): metadata only, no prompts, no keys. One attempt is one upstream request; a request that falls back or retries counts several times. Token counts are the provider's own, on the attempts that succeeded. The log has no seat field, so the table is per model; seats that share a model (verifier and critic) are not told apart.

## Models, tokens and spend

| Model | Seats | Attempts ok | Errors (of which 429) | Prompt tokens | Completion tokens | Spend (USD) |
|---|---|---|---|---|---|---|
| `@cf/openai/gpt-oss-120b` | critic, verifier | 118 | 45 (45) | 4,591,502 | 21,860 | 0.00 |
| `gemini-3.5-flash-lite` | lead | 187 | 0 (0) | 8,581,195 | 12,727 | 0.00 |
| `gemini-3.1-flash-lite` | builder, specialist | 196 | 39 (39) | 12,387,382 | 49,499 | 0.00 |
| **Total** | | 501 | 84 (84) | 25,560,079 | 84,086 | 0.00 |

## Time and rate

| | |
|---|---|
| First request | Sun 20 Dec 18:50 +06 (2026-12-20T12:50:30Z); the first minutes are preflight probes, the dispatch was sent at 19:01 |
| Last request | Sun 20 Dec 19:32 +06 (2026-12-20T13:32:52Z) |
| Wall-clock window | 0.71 hours (about 0.52 hours from the dispatch to the last request) |
| Attempts per hour (average) | 828.5 |
| Busiest hour | 2026-12-20T13:00Z with 579 attempts |
| Spend | 0.00 USD (free-tier keys) |

## Hardware

Lenovo 82XM laptop, AMD Ryzen 7 7730U with Radeon Graphics, 16 logical cores, 13.8 GB installed memory (8.7 GB visible to WSL2), Windows 11 Home with WSL2 (Linux 6.18).

## Details

Fallbacks used (estimated, `from -> to`: times):
- `@cf/openai/gpt-oss-120b -> gemini-3.1-flash-lite`: 19
- `@cf/openai/gpt-oss-120b -> gemini-3.5-flash-lite`: 24
- `gemini-3.1-flash-lite -> @cf/openai/gpt-oss-120b`: 5
- `gemini-3.1-flash-lite -> gemini-3.5-flash-lite`: 32

Same-model retries (estimated): 2. Errors by code: 429: 84. How successful answers ended: length: 2, STOP: 383, stop: 52, tool_calls: 64.
