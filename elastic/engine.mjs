export const modelId = "onnx-community/LFM2.5-350M-ONNX";
export const revision = "7dd4999565b0342c381ba90a3d8fc467d6df19c4";
export const count = (s) => s.trim().split(/\s+/).filter(Boolean).length;
export async function rewrite(generator, text, level) {
  const length = count(text);
  const goal = Math.max(
    4,
    Math.round(length * [0.22, 0.55, 1, 1.5, 2.1][level + 2]),
  );
  const task = {
    "-2": "Give this story a short title. Output only the title.",
    "-1": "Rewrite this in one shorter sentence without losing the main idea.",
  }[level];
  const prompt = [
    {
      role: "system",
      content: "You are a skilled copy editor. Return only the requested text.",
    },
    { role: "user", content: task + " Aim for " + goal + " words.\n\n" + text },
  ];
  if (level > 0)
    prompt[1].content =
      "Continue this paragraph with two sentences in the same style. Write only the next two sentences.\n\n" +
      text;
  const answer = await generator(prompt, {
    do_sample: false,
    max_new_tokens: Math.min(420, Math.max(52, goal * 2 + 28)),
    repetition_penalty: 1.09,
  });
  let result = answer[0].generated_text
    .at(-1)
    .content.trim()
    .replace(/^["“]|["”]$/g, "")
    .replace(/\s+/g, " ");
  if (level !== -2 && !/[.!?]$/.test(result))
    result = result.replace(/([.!?])[^.!?]*$/, "$1");
  if (level <= 0) return result;
  const more = result
    .replace(text, "")
    .trim()
    .match(/[^.!?]+[.!?]+/g);
  if (!more) return text;
  return text + " " + more.slice(0, level).join("").trim();
}
