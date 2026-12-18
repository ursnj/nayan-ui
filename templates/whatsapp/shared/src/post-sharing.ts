import { capture } from 'nayan-ui/capture';
import type { NViewRef } from 'nayan-ui/components';
import { files } from 'nayan-ui/files';
import { sharing } from 'nayan-ui/sharing';

export async function sharePostImage(view: NViewRef, text: string, isCurrent: () => boolean) {
  if (!isCurrent()) return;

  const image = await capture.screen();
  let cropped: string;
  try {
    if (!isCurrent()) return;
    cropped = (await view.captureImage(image.uri, { width: image.width / image.scale, height: image.height / image.scale })).base64;
  } finally {
    await capture.release(image.uri).catch(() => {});
  }

  if (!isCurrent()) return;
  const attachment = await files.writeTemporary(cropped, { fileName: 'gather-post.png', mimeType: 'image/png' });
  try {
    if (isCurrent()) await sharing.share({ uri: attachment, text, title: 'Share Gather post', mimeType: 'image/png', fileName: 'gather-post.png' });
  } finally {
    await files.removeTemporary(attachment).catch(() => {});
  }
}
