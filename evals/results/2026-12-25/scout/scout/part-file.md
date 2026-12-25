**`notes.part` is stored as `.bin` and becomes eligible for deletion after 24 hours. A half-finished upload is stored as a `.part` file, which is normally deleted as soon as the upload fails, or after 1 hour if the server died.** No timer runs either cleanup. Old files are only removed at server startup or when someone requests a new upload.

## Fully uploaded, never sent

**Stored name:** `pending-<uuid>-bin.bin` in the server's attachments folder.
- The server takes the extension from the file name, but turns `.part` into `.bin` (`apps/server/src/attachmentStore.ts:49-52`).
- `.part` is reserved for uploads still in progress. The cleanup treats any name ending in `.part` as a partial upload (`attachmentStore.ts:276`), so keeping it would get the finished file deleted after 1 hour.

**When it is deleted:** once its last-modified time is more than 24 hours old (`attachmentStore.ts:30`, `:297-299`) and a cleanup runs. That happens at two moments:
- **Server startup:** `apps/server/src/config.ts:217`, called from `cli/config.ts:375`. It is skipped when directory preparation is off, as in `doctor --dry-run` (`cli/doctor.ts:213`).
- **A request for an upload URL:** at most once every 15 minutes per attachments folder (`apps/server/src/assets/AttachmentUpload.ts:38`, `:73-81`).

So 24 hours is a minimum. If the server stays up and nobody attaches anything, the file stays.

**Deleted sooner:** removing the file from the chat box (`apps/web/src/components/chat/ChatComposer.tsx:1447`) or discarding the draft (`apps/web/src/lib/discardComposerDraft.ts:43`) makes the web app ask the server to delete it. The server does so with no age check (`ws.ts:3373`, `AttachmentUpload.ts:270-288`).

## Cut off halfway

**Stored name:** `pending-<uuid>-bin.bin.<another uuid>.part` (`AttachmentUpload.ts:176`). The final `.bin` is only created once the byte count matches (`:197-205`), so a cut-off upload never leaves one.

| | Finished, not sent | Cut off, server still running | Cut off because the server died |
|---|---|---|---|
| File left behind | `….bin` | None | `….bin.<uuid>.part` |
| Deleted | After 24 hours | Immediately | After 1 hour (`attachmentStore.ts:31`) |
| Trigger | Startup or an upload URL request | The upload's own cleanup step (`AttachmentUpload.ts:264-266`) | Startup or an upload URL request |

If the server restarts within an hour of dying, the startup cleanup leaves the `.part` file because it is still too new. It then waits for a later upload URL request or another restart.

## Not proven

- I didn't trace how the HTTP library reports a dropped connection. The cleanup step covers a short body, an error or an interruption, but a connection that hangs would keep its `.part` file until the request ends.
- The scouts found no setting that changes the 24-hour or 1-hour limits.
- This comes from reading the code; I didn't run an upload.

All 47 scout quotes matched the code, and the repo's files are unchanged.
