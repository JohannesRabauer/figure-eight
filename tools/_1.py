from _ed import edit
edit('tools/serve.mjs',[("  const file = path.join(root, p);\n  if (!file.startsWith(root))","  // /tools/ and /public/ only exist locally, so the test bots can drive the real page\n  const dev = /^\\/(tools|public)\\//.test(p), base = dev ? path.join(root, '..') : root;\n  const file = path.join(base, p);\n  if (!file.startsWith(base))"),
("'.svg'","'.mjs': 'text/javascript', '.svg'")])
edit('public/js/main.js',[("  const k = input.keys;\n  if (demo)","  const k = input.keys;\n  if (!demo && window.fe?.auto) return window.fe.auto(g, p);\n  if (demo)")])
