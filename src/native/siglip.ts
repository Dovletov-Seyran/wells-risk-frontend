import {
  AutoProcessor,
  AutoTokenizer,
  RawImage,
  SiglipTextModel,
  SiglipVisionModel,
  env,
} from "@huggingface/transformers";

const MODEL = "Xenova/siglip-base-patch16-224";
const TEXT_BATCH_SIZE = 16;

env.allowLocalModels = false;
// Один поток совместим с WebView без cross-origin isolation.
env.backends.onnx.wasm!.numThreads = 1;
// Vite включает WASM для ONNX Runtime в пакет приложения.
env.backends.onnx.wasm!.wasmPaths = undefined;

let textEncoder: ReturnType<typeof loadTextEncoder> | undefined;
let imageEncoder: ReturnType<typeof loadImageEncoder> | undefined;

function loadTextEncoder() {
  return Promise.all([
    AutoTokenizer.from_pretrained(MODEL),
    SiglipTextModel.from_pretrained(MODEL, { dtype: "q8" }),
  ]).catch((error: unknown) => {
    textEncoder = undefined;
    throw error;
  });
}

function loadImageEncoder() {
  return Promise.all([
    AutoProcessor.from_pretrained(MODEL),
    SiglipVisionModel.from_pretrained(MODEL, { dtype: "q8" }),
  ]).catch((error: unknown) => {
    imageEncoder = undefined;
    throw error;
  });
}

function unitVector(values: number[]): number[] {
  const magnitude = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  return magnitude === 0 ? values : values.map((value) => value / magnitude);
}

export async function textVectors(descriptions: string[]) {
  const [tokenizer, model] = await (textEncoder ??= loadTextEncoder());
  const result: Record<string, number[]> = {};
  for (let offset = 0; offset < descriptions.length; offset += TEXT_BATCH_SIZE) {
    const batch = descriptions.slice(offset, offset + TEXT_BATCH_SIZE);
    const inputs = tokenizer(batch, { padding: "max_length", truncation: true });
    const { pooler_output } = await model(inputs);
    const vectors = pooler_output.tolist() as number[][];
    for (const [index, text] of batch.entries()) {
      result[text] = unitVector(vectors[index]);
    }
  }
  return result;
}

export async function imageVector(file: File) {
  const [processor, model] = await (imageEncoder ??= loadImageEncoder());
  const image = await RawImage.fromBlob(file);
  const { pooler_output } = await model(await processor(image));
  const [vector] = pooler_output.tolist() as number[][];
  return unitVector(vector);
}
