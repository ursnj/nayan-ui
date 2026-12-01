import { expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// NAYAN_IOS_IMAGE_PICKER_TEST=1 bun test native/tests/image-picker-ios.test.ts
test.skipIf(process.env.NAYAN_IOS_IMAGE_PICKER_TEST !== '1')(
  'iOS image picker releases jobs that fail synchronously and accepts the next request',
  async () => {
    const run = async (command: string[]) => {
      const child = Bun.spawn(command, { stdout: 'pipe', stderr: 'pipe' });
      const [output, error, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
      expect(code, error || output).toBe(0);
      return output.trim();
    };
    const { devices } = JSON.parse(await run(['xcrun', 'simctl', 'list', 'devices', 'booted', '-j'])) as {
      devices: Record<string, { udid: string }[]>;
    };
    const simulator = Object.values(devices).flat()[0]?.udid;
    if (!simulator) throw new Error('Boot an iOS simulator first');
    const temporary = await mkdtemp(join(tmpdir(), 'nayan-image-picker-ios-'));
    try {
      const source = join(temporary, 'image-picker.mm');
      const executable = join(temporary, 'image-picker');
      const implementation = resolve(import.meta.dir, '../image-picker/ios/ImagePicker.mm');
      await writeFile(
        source,
        `
#include ${JSON.stringify(implementation)}
#include <cassert>

namespace nayan {
UIWindowScene *appServiceScene() { return nil; }
}

void engine_image_color_matrix(uint32_t, double, double *) { assert(false); }

int main() {
  @autoreleasepool {
    int count = 0;
    for (NSString *action in @[@"image.camera", @"image.library", @"image.camera"]) {
      nayan::requestImagePicker(@{@"action": action, @"options": @{}}, [&](std::string, std::string error) {
        assert(error == "Image picker requires a foreground view controller");
        assert(activeImage == nil);
        ++count;
      });
    }
    assert(count == 3);
  }
}
`
      );
      const sdk = await run(['xcrun', '--sdk', 'iphonesimulator', '--show-sdk-path']);
      await run([
        'xcrun',
        '--sdk',
        'iphonesimulator',
        'clang++',
        '-std=c++20',
        '-fobjc-arc',
        '-fblocks',
        '-target',
        `${process.arch === 'arm64' ? 'arm64' : 'x86_64'}-apple-ios16.4-simulator`,
        '-isysroot',
        sdk,
        '-I',
        resolve(import.meta.dir, '../../shared/cpp'),
        '-I',
        resolve(import.meta.dir, '../core/include'),
        ...[
          'UIKit',
          'Foundation',
          'CoreGraphics',
          'QuartzCore',
          'CoreImage',
          'PhotosUI',
          'AVFoundation',
          'ImageIO',
          'UniformTypeIdentifiers'
        ].flatMap((framework) => ['-framework', framework]),
        source,
        '-o',
        executable
      ]);
      await run(['xcrun', 'simctl', 'spawn', simulator, executable]);
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  },
  30_000
);
