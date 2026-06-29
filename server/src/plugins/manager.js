const pluginRepo = require('../db/pluginRepository');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const config = require('../config');

const builtinHooks = {
  'builtin:sticky-organizer': {
    onStickyAdd: (ctx, sticky) => {
      const colors = sticky.color;
      ctx.log(`sticky-organizer saw sticky with color ${colors}`);
      return sticky;
    },
  },
  'builtin:vote-counter': {
    onStickyAdd: (ctx, sticky) => { ctx.log('vote-counter initialized'); return sticky; },
    onExport: (ctx) => { ctx.log('vote-counter export hook'); },
  },
};

function getHooks(entryPoint) {
  if (builtinHooks[entryPoint]) return builtinHooks[entryPoint];
  // load external plugin from disk
  const file = path.join(config.pluginDir, entryPoint, 'index.js');
  if (!fs.existsSync(file)) return {};
  try {
    const code = fs.readFileSync(file, 'utf8');
    if (config.pluginSandbox) {
      const sandbox = { module: { exports: {} }, exports: {}, console };
      vm.createContext(sandbox);
      vm.runInContext(code, sandbox, { timeout: 1000 });
      return sandbox.module.exports.hooks || {};
    }
    const mod = require(file);
    return mod.hooks || {};
  } catch (e) {
    console.error('plugin load error', e);
    return {};
  }
}

function makeContext(sessionId) {
  return { sessionId, log: (...a) => console.log(`[plugin:${sessionId}]`, ...a) };
}

function runHook(sessionId, hookName, ...args) {
  const instances = pluginRepo.listInstances(sessionId);
  for (const inst of instances) {
    if (!inst.enabled) continue;
    const hooks = getHooks(inst.entry_point);
    const fn = hooks[hookName];
    if (typeof fn === 'function') {
      try { fn(makeContext(sessionId), ...args); } catch (e) { console.error('plugin hook error', e); }
    }
  }
}

module.exports = { getHooks, runHook, makeContext };