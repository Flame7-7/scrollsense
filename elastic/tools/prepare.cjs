const { onnx } = require("onnx-proto"),
  fs = require("fs");
const buf = fs.readFileSync(process.argv[2]);
const model = onnx.ModelProto.decode(buf);
const g = model.graph,
  n = g.node.find((n) => n.opType === "GatherBlockQuantized");
const nodes = [],
  init = [];
const add = (opType, input, out, attrs = {}) => {
  nodes.push(
    onnx.NodeProto.create({
      input,
      output: [out],
      opType,
      name: "elastic_" + out,
      attribute: Object.entries(attrs).map(([name, i]) => ({
        name,
        i,
        type: 2,
      })),
    }),
  );
  return out;
};
function shape(name, a) {
  init.push({ name, dims: [a.length], dataType: 7, int64Data: a });
  return name;
}
init.push({ name: "sixteen", dims: [1], dataType: 1, floatData: [16] });
shape("axis", [-1]);
const unpack = (k, p, dims) => {
  const packed = add("Gather", [k, n.input[1]], p + "packed");
  const x = add("Cast", [packed], p + "float", { to: 1 });
  const hi = add("Floor", [add("Div", [x, "sixteen"], p + "frac")], p + "hi");
  const lo = add(
    "Sub",
    [x, add("Mul", [hi, "sixteen"], p + "shift")],
    p + "lo",
  );
  const pairs = add(
    "Concat",
    [
      add("Unsqueeze", [lo, "axis"], p + "l"),
      add("Unsqueeze", [hi, "axis"], p + "h"),
    ],
    p + "pairs",
    { axis: -1 },
  );
  return add("Reshape", [pairs, shape(p + "dim", dims)], p + "unpacked");
};
const q = unpack(n.input[0], "q", [0, 0, 32, 32]);
const zp = unpack(n.input[3], "z", [0, 0, 32, 1]);
const s = add("Gather", [n.input[2], n.input[1]], "scales");
const centered = add("Sub", [q, zp], "centered");
const result = add(
  "Mul",
  [centered, add("Unsqueeze", [s, "axis"], "scale")],
  "dequantized",
);
add("Reshape", [result, shape("embeddingShape", [0, 0, 1024])], n.output[0]);
const varint = (i) => (i < 128 ? [i] : [128 + (i % 128), ...varint(i >> 7)]);
const wrapped = (buf, key) =>
  Buffer.concat([Buffer.from([key, ...varint(buf.length)]), buf]);
const part = wrapped(onnx.NodeProto.encode(n).finish(), 10);
const start = buf.indexOf(part);
const graph = onnx.GraphProto.encode(g).finish();
console.log(start, graph.length, buf.indexOf(graph), buf.slice(0, 45));
const replacement = Buffer.concat([
  ...nodes.map((node) => wrapped(onnx.NodeProto.encode(node).finish(), 10)),
  ...init.map((t) => wrapped(onnx.TensorProto.encode(t).finish(), 42)),
]);
let i = 0;
while (buf[i] !== 58) i++;
let num = 0,
  j = i + 1,
  shift = 0;
do {
  num += (buf[j] & 127) << shift;
  shift += 7;
} while (buf[j++] & 128);
console.log(i, j, num, buf.length, part.length, replacement.length);
if (start < 0 || num < 100000) throw Error();
const metadata = {
  start,
  old: part.length,
  offset: i + 1,
  newSize: varint(num + replacement.length - part.length),
  payload: replacement.toString("base64"),
};
fs.writeFileSync(
  "compat.mjs",
  `// Generated with prepare.cjs for the pinned revision. See README.
const patch=${JSON.stringify(metadata)}
export async function compatibleGraph(response){
 const bytes=new Uint8Array(await response.arrayBuffer())
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
 if(hash!=='${require("crypto").createHash("sha256").update(buf).digest("hex")}')throw Error('Unexpected model graph')
 const {start,old,offset,newSize,payload}=patch
 const replacement=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
 bytes.set(newSize,offset)
 const blob=new Blob([bytes.subarray(0,start),replacement,bytes.subarray(start+old)])
 return new Response(blob,{headers:{'content-length':String(blob.size),'content-type':'application/octet-stream'}})
}`,
);
