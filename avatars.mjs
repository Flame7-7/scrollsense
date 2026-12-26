const colors = ["#f7be9b", "#e9ac78", "#f6c09b", "#a75f43"];
const back = ["#fcd88e", "#aacfff", "#f6bdcc", "#b9dccc"];
export function avatar(n) {
  const hair = [
    "M7 44Q0 4 30 4Q59 0 56 46L49 60H11Z",
    "M13 40Q3 32 10 15Q5 9 18 11Q19 3 27 7Q41 1 48 11Q60 16 50 39Z",
    "M4 52Q3 2 32 4Q57 2 58 52Z",
    "M10 36Q0 26 8 21Q2 8 18 9Q21 1 31 6Q39 0 47 9Q60 9 56 20Q62 29 52 37Z",
  ][n];
  const fringe = [
    "M10 31Q9 8 31 9Q52 10 52 32Q40 28 34 15Q27 29 10 31",
    "M10 29Q9 5 42 10L52 29L39 19Q26 26 24 23L26 19Z",
    "M11 30Q11 7 32 7Q53 9 52 30L34 28L30 20L28 29Z",
    "M11 27Q12 5 36 7Q57 12 51 30L45 21Q30 27 18 21Z",
  ][n];
  return `<svg aria-hidden="true" viewBox="0 0 64 64"><rect width="64" height="64" fill="${back[n]}"/><path d="${hair}" fill="#292429"/><path d="M8 67Q12 49 32 50Q52 49 56 67" fill="${["#ed6837", "#315ba1", "#b1415b", "#29605a"][n]}"/><g fill="${colors[n]}"><ellipse cx="32" cy="33" rx="19" ry="21"/><circle cx="14" cy="35" r="4"/><circle cx="50" cy="35" r="4"/></g><path d="${fringe}" fill="#292429"/><g fill="#272128"><ellipse cx="24" cy="34" rx="1.9" ry="2.7"/><ellipse cx="40" cy="34" rx="1.9" ry="2.7"/></g><g fill="none" stroke="#322227" stroke-linecap="round" stroke-width="1.7"><path d="M27 43Q32 48 37 43"/>${n === 1 || n === 2 ? '<circle cx="23" cy="34" r="7"/><circle cx="41" cy="34" r="7"/><path d="M30 34h4"/>' : ""}</g></svg>`;
}
