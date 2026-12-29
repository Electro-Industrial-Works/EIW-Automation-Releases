const luminance = (pixels, offset) => (77 * pixels[offset] + 150 * pixels[offset + 1] + 29 * pixels[offset + 2]) >>> 8;

function addBitonalPage(doc, page, canvas, threshold) {
    const { pushGraphicsState, scale, drawObject, popGraphicsState } = globalThis.PDFLib;
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    const stride = Math.ceil(width / 8);
    const packed = new Uint8Array(stride * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const offset = (y * width + x) * 4;
            if (luminance(pixels, offset) >= threshold) packed[y * stride + (x >> 3)] |= 128 >> (x & 7);
        }
    }
    const stream = doc.context.flateStream(packed, {
        Type: 'XObject', Subtype: 'Image', Width: width, Height: height, ColorSpace: 'DeviceGray', BitsPerComponent: 1,
    });
    const resource = page.node.newXObject('Bitonal', doc.context.register(stream));
    page.pushOperators(pushGraphicsState(), scale(page.getWidth(), page.getHeight()), drawObject(resource), popGraphicsState());
    return stream.getContentsSize();
}

export async function compressPages(source, settings, renderPage, canvasBlob, checkBytes, progress) {
    const { PDFDocument } = globalThis.PDFLib;
    const doc = await PDFDocument.create();
    let total = 0;
    for (let index = 0; index < source.count; index++) {
        progress(index + 1, source.count);
        const { canvas, base } = await renderPage(source, index, settings.dpi);
        try {
            const page = doc.addPage([base.width, base.height]);
            if (settings.threshold !== null) {
                total += addBitonalPage(doc, page, canvas, settings.threshold);
            } else {
                const encoded = await canvasBlob(canvas, 'image/jpeg', settings.quality);
                if (encoded.type !== 'image/jpeg') throw new Error('JPEG encoding failed');
                total += encoded.size;
                checkBytes(total);
                const image = await doc.embedJpg(await encoded.arrayBuffer());
                page.drawImage(image, { x: 0, y: 0, width: base.width, height: base.height });
            }
            checkBytes(total);
        } finally {
            canvas.width = canvas.height = 1;
        }
    }
    const output = await doc.save({ useObjectStreams: true });
    checkBytes(output.length);
    return output;
}
