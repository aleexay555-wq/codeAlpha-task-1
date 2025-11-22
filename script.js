(() => {
  const screenEl = document.getElementById('screen');
  const previewEl = document.getElementById('preview');
  const keysEl = document.querySelector('.keys');

  let input = '0';
  let degMode = true;

  const operators = ['+', '-', '×', '÷', '−', '*', '/', '^', '**'];

  function updateScreen() {
    screenEl.textContent = input || '0';
    updatePreview();
  }

  function toEvalString(expr) {
    let s = expr
      .replace(/−/g, '-')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/\^/g, '**')
      .replace(/π/g, 'Math.PI')
      .replace(/\bE\b/g, 'Math.E')
      .replace(/\bsin\s*\(/g, 'SIN(')
      .replace(/\bcos\s*\(/g, 'COS(')
      .replace(/\btan\s*\(/g, 'TAN(')
      .replace(/\bln\s*\(/g, 'LN(')
      .replace(/\blog\s*\(/g, 'LOG10(')
      .replace(/√\s*\(/g, 'SQRT(')
      .replace(/\bsqrt\s*\(/g, 'SQRT(')
      .replace(/\bpow\s*\(/g, 'POW(');
    s = s.replace(/[^0-9+\-*/().,% A-Za-z_*]/g, '');
    return s;
  }

  const G = (typeof window !== 'undefined' ? window : globalThis);
  G.SIN = (x) => Math.sin(degMode ? x * Math.PI / 180 : x);
  G.COS = (x) => Math.cos(degMode ? x * Math.PI / 180 : x);
  G.TAN = (x) => Math.tan(degMode ? x * Math.PI / 180 : x);
  G.LN = (x) => Math.log(x);
  G.LOG10 = (x) => Math.log10(x);
  G.SQRT = (x) => Math.sqrt(x);
  G.POW = (a, b) => Math.pow(a, b);
  G.FACT = (n) => {
    n = Number(n);
    if (!Number.isFinite(n) || n < 0) return NaN;
    if (!Number.isInteger(n)) return NaN;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  G.INV = (x) => 1 / x;

  function safeEvaluate(expr) {
    const clean = toEvalString(expr);
    if (!clean) return '';
    if (/[+\-*/.(]$/.test(clean)) return '';
    try {
      const result = Function('"use strict"; return (' + clean + ')')();
      if (typeof result === 'number' && Number.isFinite(result)) {
        return result.toString();
      }
    } catch (_) {}
    return '';
  }

  function updatePreview() {
    const res = safeEvaluate(input);
    previewEl.textContent = res || '0';
  }

  function clearAll() {
    input = '0';
    updateScreen();
  }

  function backspace() {
    if (input.length <= 1) {
      input = '0';
    } else {
      input = input.slice(0, -1);
    }
    updateScreen();
  }

  function getLastOperandBounds() {
    let i = input.length - 1;
    while (i >= 0 && input[i] === ' ') i--;
    if (i < 0) return { start: 0, end: 0 };
    if (input[i] === ')') {
      let depth = 0;
      let end = i + 1;
      while (i >= 0) {
        if (input[i] === ')') depth++;
        else if (input[i] === '(') depth--;
        if (depth === 0) break;
        i--;
      }
      const start = Math.max(0, i);
      return { start, end };
    }
    const m = /[A-Za-zπE0-9.]+$/.exec(input.slice(0, i + 1));
    if (m) {
      const end = i + 1;
      const start = end - m[0].length;
      return { start, end };
    }
    return { start: Math.max(0, i), end: i + 1 };
  }

  function append(value) {
    if (input === '0' && /[0-9.]/.test(value)) {
      input = value === '.' ? '0.' : value;
      updateScreen();
      return;
    }
    const last = input[input.length - 1] || '';
    if (operators.includes(value)) {
      if (operators.includes(last)) {
        if (value === '-' && last !== '-') {
          input += value;
        } else {
          input = input.slice(0, -1) + value;
        }
      } else {
        input += value;
      }
      updateScreen();
      return;
    }
    if (value === '.') {
      const seg = input.split(/[+\-×÷*/()]/).pop();
      if (seg.includes('.')) {
        return;
      }
    }
    input += value;
    updateScreen();
  }

  function insertFnCall(name) {
    if (input === '0') input = '';
    input += name + '(';
    updateScreen();
  }

  function wrapLastOperand(wrapper) {
    const { start, end } = getLastOperandBounds();
    const before = input.slice(0, start);
    const operand = input.slice(start, end);
    const after = input.slice(end);
    input = before + wrapper(operand || '0') + after;
    updateScreen();
  }

  function applySquare() {
    wrapLastOperand((op) => `(${op})^2`);
  }

  function applyPow() {
    if (input === '0') input = '';
    input += '^';
    updateScreen();
  }

  function applyFact() {
    wrapLastOperand((op) => `FACT(${op})`);
  }

  function applyPi() {
    if (input === '0') input = '';
    input += 'π';
    updateScreen();
  }

  function applyE() {
    if (input === '0') input = '';
    input += 'E';
    updateScreen();
  }

  function applyInv() {
    wrapLastOperand((op) => `INV(${op})`);
  }

  function applyPercent() {
    wrapLastOperand((op) => `(${op})/100`);
  }

  function toggleSign() {
    const { start, end } = getLastOperandBounds();
    const before = input.slice(0, start);
    let operand = input.slice(start, end);
    const after = input.slice(end);
    if (operand.startsWith('-')) operand = operand.slice(1);
    else operand = '-' + operand;
    input = before + operand + after;
    updateScreen();
  }

  function equals() {
    const res = safeEvaluate(input);
    if (res !== '') {
      input = res;
      updateScreen();
    }
  }

  keysEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const { action, value, fn } = btn.dataset;
    if (action === 'clear') return clearAll();
    if (action === 'backspace') return backspace();
    if (action === 'equals') return equals();
    if (action === 'toggle-deg') {
      degMode = !degMode;
      btn.setAttribute('aria-pressed', String(degMode));
      btn.textContent = degMode ? 'DEG' : 'RAD';
      updateScreen();
      return;
    }
    if (fn) {
      switch (fn) {
        case 'sin': return insertFnCall('sin');
        case 'cos': return insertFnCall('cos');
        case 'tan': return insertFnCall('tan');
        case 'ln': return insertFnCall('ln');
        case 'log': return insertFnCall('log');
        case 'sqrt': return insertFnCall('sqrt');
        case 'square': return applySquare();
        case 'pow': return applyPow();
        case 'fact': return applyFact();
        case 'pi': return applyPi();
        case 'euler': return applyE();
        case 'inv': return applyInv();
        case 'percent': return applyPercent();
        case 'sign': return toggleSign();
      }
    }
    if (value) return append(value);
  });

  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if (/^[0-9]$/.test(k)) return append(k);
    if (k === '.') return append('.');
    if (k === '+' || k === '-') return append(k);
    if (k === '*') return append('×');
    if (k === '/') return append('÷');
    if (k === '(' || k === ')') return append(k);
    if (k === '^') return append('^');
    if (k.toLowerCase() === 'p' && (e.ctrlKey || e.altKey)) { e.preventDefault(); return applyPi(); }
    if (k.toLowerCase() === 'e' && (e.ctrlKey || e.altKey)) { e.preventDefault(); return applyE(); }
    if (k === '%') { e.preventDefault(); return applyPercent(); }
    if (k === '!') { e.preventDefault(); return applyFact(); }
    if (k === 'Enter' || k === '=') { e.preventDefault(); return equals(); }
    if (k === 'Backspace') return backspace();
    if (k === 'Escape' || k === 'Delete') return clearAll();
  });

  screenEl.focus();
  updateScreen();
})();
