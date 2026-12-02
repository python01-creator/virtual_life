# Commute arrival connection

This function is prepared but requires deployment and a **realtime subway** key issued by Seoul Open Data Plaza. The sample key only supports Seoul Station. Do not put a key in config.js or commit it.

1. Set `SEOUL_SUBWAY_API_KEY` in the project's Edge Function Secrets.
2. Deploy `commute-arrivals` with JWT verification enabled. The handler also checks the user via Auth and the existing `hq_approved()` RPC. No service-role key is needed.
3. Add any additional production origins explicitly to `origins`; do not use `*`.
4. Test two station requests at least five seconds apart. Verify upstream freshness and correct direction before relying on alerts.

The app stores each user's route and chosen hours in their RLS-protected `life_settings` row (`commute-v1`). Routes are not included in frontend defaults. The server stores no trip history and logs neither keys nor route requests. An in-memory 30-second cache reduces repeated upstream calls; it is not a durable/global usage limiter. Keep Seoul API quotas conservative and monitor usage before inviting more users.

Alerts are in-app only while the commute panel is open and the app visible. This does **not** implement background push, arrival-at-destination detection, or live whole-route/transfer prediction. A manually entered ride duration gives only a labelled estimate.

Official API: https://data.seoul.go.kr/dataList/OA-12764/A/1/datasetView.do
