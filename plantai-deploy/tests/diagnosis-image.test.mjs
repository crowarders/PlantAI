import assert from "node:assert/strict";
import { test } from "node:test";
import { prepareDiagnosisImage } from "../src/image.js";

test("empty and oversized photos stop before decoding", async () => {
  await assert.rejects(prepareDiagnosisImage(new Blob()), /25 МБ/);
  await assert.rejects(prepareDiagnosisImage({ size: 26 * 1024 * 1024 }), /25 МБ/);
});

test("diagnosis sends JPEG only and releases the input URL", async (t) => {
  const revoked = [];
  const encodes = [];
  let badInput = false;
  let large = false;
  t.mock.method(URL, "createObjectURL", () => "blob:test");
  t.mock.method(URL, "revokeObjectURL", url => revoked.push(url));
  t.after(() => { delete globalThis.Image; delete globalThis.document; });
  globalThis.Image = class {
    naturalWidth = 3200;
    naturalHeight = 1600;
    set src(_) { if (badInput) this.onerror(); else this.onload(); }
  };
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, drawImage() {} }),
      toDataURL(type, quality) {
        encodes.push([type, this.width, this.height, quality]);
        return "data:image/jpeg;base64," + (large && quality === 0.85 ? "x".repeat(2_500_000) : "YWJj");
      },
    }),
  };
  const file = new Blob(["sample"], {type:"image/png"});
  assert.equal(await prepareDiagnosisImage(file), "data:image/jpeg;base64,YWJj");
  assert.deepEqual(encodes[0], ["image/jpeg",1568,784,0.85]);
  large = true;
  assert.equal(await prepareDiagnosisImage(file), "data:image/jpeg;base64,YWJj");
  assert.deepEqual(encodes.at(-1), ["image/jpeg",1280,640,0.68]);
  badInput = true;
  await assert.rejects(prepareDiagnosisImage(file), /Зургийг нээж чадсангүй/);
  assert.deepEqual(revoked, ["blob:test","blob:test","blob:test"]);
});
