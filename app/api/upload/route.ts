import { NextRequest, NextResponse } from 'next/server';

const IMGBB_API_KEY = process.env.IMGBB_API_KEY || 'f4df601fbbe9f7e258525727fabc681c';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const imageFile = formData.get('image') || formData.get('file');

    if (!imageFile) {
      return NextResponse.json(
        { success: false, error: 'No image file provided' },
        { status: 400 }
      );
    }

    let fileBlob: Blob;
    let fileName = 'upload.png';

    if (imageFile instanceof Blob) {
      fileBlob = imageFile;
      fileName = (imageFile as any).name || 'upload.png';
    } else if (typeof imageFile === 'string') {
      const mimeMatch = imageFile.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
      const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
      const base64Data = imageFile.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      fileBlob = new Blob([buffer], { type: mimeType });
      fileName = `upload.${ext}`;
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid image format' },
        { status: 400 }
      );
    }

    let lastError = 'Image upload failed';

    // 1. Primary provider: ImgBB
    try {
      const imgbbFormData = new FormData();
      imgbbFormData.append('image', fileBlob, fileName);

      const imgbbResponse = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: 'POST',
        body: imgbbFormData,
        signal: AbortSignal.timeout(10000),
      });

      const json = await imgbbResponse.json().catch(() => null);
      if (json?.success && json?.data?.url) {
        return NextResponse.json({
          success: true,
          url: json.data.url,
          display_url: json.data.display_url,
          thumb: json.data.thumb?.url || json.data.url,
          delete_url: json.data.delete_url,
          provider: 'imgbb',
        });
      }
      if (json?.error?.message) {
        lastError = json.error.message;
      }
    } catch (err: any) {
      lastError = err?.message || 'ImgBB unreachable';
    }

    // 2. Automatic fallback provider: Catbox.moe (permanent direct HTTPS image URL, no key required)
    try {
      const catboxFormData = new FormData();
      catboxFormData.append('reqtype', 'fileupload');
      catboxFormData.append('fileToUpload', fileBlob, fileName);

      const catboxResponse = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST',
        body: catboxFormData,
        signal: AbortSignal.timeout(15000),
      });

      const catboxUrl = (await catboxResponse.text()).trim();
      if (catboxResponse.ok && catboxUrl.startsWith('https://')) {
        return NextResponse.json({
          success: true,
          url: catboxUrl,
          display_url: catboxUrl,
          thumb: catboxUrl,
          provider: 'catbox',
        });
      }
      if (catboxUrl) {
        lastError = `Fallback upload failed: ${catboxUrl.slice(0, 120)}`;
      }
    } catch (err: any) {
      lastError = err?.message || lastError;
    }

    // 3. Secondary fallback provider: Litterbox / 0x0.st? No — return clean error if both fail
    return NextResponse.json(
      { success: false, error: lastError },
      { status: 502 }
    );
  } catch (error: any) {
    console.error('[Upload API] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal upload error' },
      { status: 500 }
    );
  }
}
