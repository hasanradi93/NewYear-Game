# Security review, 31 December 2026

Status: draft, still being completed. Independent review; the reviewer did not write this code.

## Verdict

Nobody but the owner gets into the dashboard or reads messages: every attack on that door failed. No code can be injected.
The weak point is flooding. One anonymous request can store thousands of records, and an open dashboard then uses up the free
day by itself.

## Findings

### High 1. A message flood switches off the dashboard and the counting

`admin/data/year-store.ts:80`, `admin/dashboard/office-page.ts:113`

Proven locally: one anonymous request with 1000 messages. The open dashboard then read 2000 records every minute.
