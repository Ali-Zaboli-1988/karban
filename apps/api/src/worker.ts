/**
 * Worker entrypoint (same codebase, separate process). Will host BullMQ processors:
 * email, sms, search-index sync, notifications, nightly reindex, job expiry.
 */
async function main() {
  console.log('karban worker started (no processors registered yet)');
  setInterval(() => undefined, 1 << 30);
}
main();
