    const asciiEl = document.getElementById("ascii-background");
    const textCanvas = document.getElementById("textCanvas");
    const bufferCanvas = document.getElementById("buffer");
    const ctx = textCanvas.getContext("2d");
    const btx = bufferCanvas.getContext("2d");

    const NUM_TRAILS = 5;
    const TRAIL_SPACING = 200;
    const asciiChars = " .:-=+*%#@";
    const ORIGINAL_TEXT_CHAR = "@";
    const text = "$W4G RADIO";

    const MIN_FONT_SIZE = 20;
    const MAX_FONT_SIZE = 80;
    const FONT_SIZE_STEP = 2;
    const TEXT_OFFSET_X = -0.09;
    const TEXT_OFFSET_Y = -0.25;

    const CHAR_WIDTH = 6;
    const CHAR_HEIGHT = 12;

    let W = 0, H = 0, COLS = 0, ROWS = 0;
    let fontSize = 100;
    let textLines = [];
    let trailBuffers = [];

    function calculateTextLayout() {
      const words = text.split(' ');
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      let bestSize = MIN_FONT_SIZE;
      let bestLines = words;

      for (let size = MIN_FONT_SIZE; size <= MAX_FONT_SIZE; size += FONT_SIZE_STEP) {
        tempCtx.font = `${size}px 'Lucida Console', monospace`;
        let lines = [];
        let currentLine = '';

        for (let i = 0; i < words.length; i++) {
          const testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
          const metrics = tempCtx.measureText(testLine);
          if (metrics.width <= W * 0.7) currentLine = testLine;
          else {
            if (currentLine) lines.push(currentLine);
            currentLine = words[i];
          }
        }
        if (currentLine) lines.push(currentLine);

        const lineHeight = size * 1.2;
        const totalHeight = lines.length * lineHeight;
        if (totalHeight <= H * 0.35) {
          bestSize = size;
          bestLines = lines;
        } else break;
      }

      fontSize = bestSize;
      textLines = bestLines;
    }

    function resize() {
      COLS = Math.floor(window.innerWidth / CHAR_WIDTH);
      ROWS = Math.floor(window.innerHeight / CHAR_HEIGHT);
      W = COLS;
      H = ROWS * 2;

      textCanvas.width = bufferCanvas.width = W;
      textCanvas.height = bufferCanvas.height = H;

      asciiEl.style.width = `${COLS * CHAR_WIDTH}px`;
      asciiEl.style.height = `${ROWS * CHAR_HEIGHT}px`;

      trailBuffers = new Array(NUM_TRAILS).fill(null).map(() => {
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        return c;
      });

      calculateTextLayout();
    }

    window.addEventListener("resize", () => {
      clearTimeout(window._resizeTimeout);
      window._resizeTimeout = setTimeout(resize, 100);
    });

    resize();

    function drawText(ctx) {
      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${fontSize}px 'Lucida Console', monospace`;
      ctx.fillStyle = "white";

      const lineHeight = fontSize * 1.2;
      const totalHeight = textLines.length * lineHeight;
      const offsetX = TEXT_OFFSET_X * W;
      const offsetY = TEXT_OFFSET_Y * H;
      const startY = (H - totalHeight) / 2 + lineHeight / 2 + offsetY;

      for (let i = 0; i < textLines.length; i++) {
        const y = startY + i * lineHeight;
        ctx.fillText(textLines[i], W / 2 + offsetX, y);
      }
    }

    function warp(srcCtx, t, strength = 0.6) {
      const src = srcCtx.getImageData(0, 0, W, H);
      const dst = srcCtx.createImageData(W, H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const nx = x / W, ny = y / H;
          const dx = Math.sin(ny * 5 + t * 0.001) * 3 * strength;
          const dy = Math.cos(nx * 4 + t * 0.0007) * 2.5 * strength;
          const sx = Math.min(W - 1, Math.max(0, Math.floor(x + dx)));
          const sy = Math.min(H - 1, Math.max(0, Math.floor(y + dy)));
          const si = (sy * W + sx) * 4;
          const di = (y * W + x) * 4;
          dst.data[di] = src.data[si];
          dst.data[di + 1] = src.data[si + 1];
          dst.data[di + 2] = src.data[si + 2];
          dst.data[di + 3] = 255;
        }
      }
      return dst;
    }

    function toAscii(imageData) {
      const d = imageData.data;
      let out = '';

      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;

          const brightness = (d[i] + d[i + 1] + d[i + 2]) / 3;
          const index = Math.floor(brightness / 255 * (asciiChars.length - 1));
          out += asciiChars[index];
        }
        out += '\n';
      }
      return out;
    }

    function animate(time) {
      btx.fillStyle = "rgba(0, 0, 0, 0.1)";
      btx.fillRect(0, 0, W, H);

      drawText(ctx);
      for (let i = 0; i < NUM_TRAILS; i++) {
        const tOffset = time - i * TRAIL_SPACING;
        const strength = 1 + i * 2;
        const warped = warp(ctx, tOffset, strength);
        const tctx = trailBuffers[i].getContext("2d");
        tctx.putImageData(warped, 0, 0);
        btx.globalAlpha = Math.pow(0.5 - i / NUM_TRAILS, 2);
        btx.globalCompositeOperation = "lighter";
        btx.drawImage(trailBuffers[i], 0, 0);
      }

      btx.globalAlpha = 1;
      btx.globalCompositeOperation = "source-over";
      const image = btx.getImageData(0, 0, W, H);
      asciiEl.innerHTML = toAscii(image);

      requestAnimationFrame(animate);
    }

    animate(0);
