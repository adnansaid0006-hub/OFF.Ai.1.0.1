// Safe offline math evaluator (recursive descent — no eval / Function)
function evaluateMathExpression(expr: string): number | null {
  const tokens = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '^')
    .match(/(\d+(\.\d+)?|[+\-*/()^%])/g);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  function peek() {
    return tokens![pos];
  }
  function consume() {
    return tokens![pos++];
  }

  function parsePrimary(): number {
    const t = peek();
    if (t === '(') {
      consume();
      const val = parseExpr();
      if (peek() === ')') consume();
      return val;
    }
    if (t === '-') {
      consume();
      return -parsePrimary();
    }
    if (t === '+') {
      consume();
      return parsePrimary();
    }
    const n = Number(consume());
    if (Number.isNaN(n)) throw new Error('Invalid number');
    if (peek() === '%') {
      consume();
      return n / 100;
    }
    return n;
  }

  function parsePower(): number {
    let left = parsePrimary();
    while (peek() === '^') {
      consume();
      left = Math.pow(left, parsePrimary());
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      }
    }
    return left;
  }

  function parseExpr(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (op === '+') left += right;
      else left -= right;
    }
    return left;
  }

  try {
    const result = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

export function solveOffline(input: string): string | null {
  const q = input.trim();
  const lower = q.toLowerCase();

  // Percentage shortcut: "20% of 500"
  const pctMatch = lower.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    return `${pct}% of ${base} = **${((pct / 100) * base).toLocaleString(undefined, {maximumFractionDigits: 4})}**`;
  }

  // Direct arithmetic
  const mathCandidate = q
    .replace(/^(what is|calculate|solve|compute|hisab|kitna hota hai)\s+/i, '')
    .replace(/[?=]+$/g, '')
    .trim();
  if (/^[\d\s+\-*/().^%×÷]+$/.test(mathCandidate) && /\d/.test(mathCandidate) && /[+\-*/^×÷%]/.test(mathCandidate)) {
    const res = evaluateMathExpression(mathCandidate);
    if (res !== null) {
      return `Result: **${Number(res.toFixed(6)).toString()}**`;
    }
  }

  // Simple unit conversions
  const kmMatch = lower.match(/(\d+(?:\.\d+)?)\s*km\s+(?:to|in)\s+miles?/);
  if (kmMatch) {
    const v = Number(kmMatch[1]);
    return `${v} km = **${(v * 0.621371).toFixed(3)} miles**`;
  }
  const cMatch = lower.match(/(-?\d+(?:\.\d+)?)\s*(?:c|celsius)\s+(?:to|in)\s+(?:f|fahrenheit)/);
  if (cMatch) {
    const v = Number(cMatch[1]);
    return `${v}°C = **${((v * 9) / 5 + 32).toFixed(1)}°F**`;
  }
  const kgMatch = lower.match(/(\d+(?:\.\d+)?)\s*kg\s+(?:to|in)\s+(?:lb|lbs|pounds?)/);
  if (kgMatch) {
    const v = Number(kgMatch[1]);
    return `${v} kg = **${(v * 2.20462).toFixed(3)} lbs**`;
  }

  return null;
}
