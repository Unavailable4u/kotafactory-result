const express = require('express');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;
const STATE_FILE = './data/state.json';

// Ensure directory exists
if (!fs.existsSync('./data')) {
    fs.mkdirSync('./data');
}

// Load state if exists
let state = {
  teams: [],
  deployments: [],
  releases: [],
  advisories: [],
  scans: [],
  changes: [],
  plans: [],
  yanks: [],
  freezes: [],
  tokens: {},
  highest_day: 0,
  idempotency_keys: {}
};

if (fs.existsSync(STATE_FILE)) {
    state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
}

const saveState = () => {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state));
};

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Reset endpoint
app.post('/_test/reset', (req, res) => {
  state = {
    teams: req.body.teams,
    deployments: req.body.deployments,
    releases: [],
    advisories: [],
    scans: [],
    changes: [],
    plans: [],
    yanks: [],
    freezes: [],
    tokens: {
      [req.body.feed_token]: { role: 'feed' },
      [req.body.scanner_token]: { role: 'scanner' },
      [req.body.ops_token]: { role: 'ops' }
    },
    highest_day: 0,
    idempotency_keys: {}
  };
  
  // Register team tokens
  req.body.teams.forEach(t => {
      state.tokens[t.token] = { role: 'team', team_id: t.team_id };
  });
  
  saveState();
  res.status(204).send();
});

// Helper to check idempotency and record response
const handleIdempotentRequest = (req, res, action) => {
  const key = req.headers['idempotency-key'];
  if (!key) {
    return res.status(422).json({ error: { code: 'validation_failed', message: 'Missing Idempotency-Key' } });
  }

  const existing = state.idempotency_keys[key];
  if (existing) {
    if (existing.path !== req.path || JSON.stringify(existing.body) !== JSON.stringify(req.body)) {
      return res.status(409).json({ error: { code: 'idempotency_key_reuse', message: 'Key reused with different body or path' } });
    }
    return res.status(existing.status).json(existing.response);
  }

  // Execute action
  const result = action();
  
  // Save response
  state.idempotency_keys[key] = {
    path: req.path,
    body: req.body,
    status: result.status,
    response: result.response
  };
  
  saveState();
  res.status(result.status).json(result.response);
};

// Helper to validate authorization
const authorize = (req, res, roles) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'unauthenticated', message: 'Missing or invalid token' } });
  }
  const token = authHeader.split(' ')[1];
  const caller = state.tokens[token];
  if (!caller) {
    return res.status(401).json({ error: { code: 'unauthenticated', message: 'Unknown token' } });
  }
  if (roles && !roles.includes(caller.role)) {
    return res.status(403).json({ error: { code: 'forbidden', message: 'Token not allowed' } });
  }
  return caller;
};

// Ecosystem validation
const validateEcosystem = (req, res) => {
    const ecosystem = req.body.ecosystem || 'plain';
    if (!['plain', 'wren', 'heron', 'crane'].includes(ecosystem)) {
        res.status(422).json({ error: { code: 'validation_failed', message: 'Unknown ecosystem' } });
        return null;
    }
    return ecosystem;
};

// Token endpoint
app.post('/tokens', (req, res) => {
  const caller = authorize(req, res, ['ops']);
  if (!caller) return;
  
  handleIdempotentRequest(req, res, () => {
    // Validation
    const { team_id, token, day } = req.body;
    if (!team_id || !token || typeof day !== 'number') {
      return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }

    const team = state.teams.find(t => t.team_id === team_id);
    if (!team) {
      return { status: 404, response: { error: { code: 'not_found', message: 'Unknown team' } } };
    }

    if (state.tokens[token]) {
      return { status: 409, response: { error: { code: 'token_taken', message: 'Token already in use' } } };
    }

    // Update day
    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    state.highest_day = day;

    state.tokens[token] = { role: 'team', team_id: team_id };
    
    return { status: 200, response: { token: { team_id, day } } };
  });
});

// Releases endpoint
app.post('/releases', (req, res) => {
  const caller = authorize(req, res, ['feed']);
  if (!caller) return;

  const ecosystem = validateEcosystem(req, res);
  if (!ecosystem) return;

  handleIdempotentRequest(req, res, () => {
    const { package: pkg, version, day, requires = [] } = req.body;
    if (!pkg || !version || typeof day !== 'number' || !Array.isArray(requires)) {
      return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }

    if (requires.length > 10) {
      return { status: 422, response: { error: { code: 'validation_failed', message: 'Too many requirements' } } />;
    }

    for (const reqItem of requires) {
      if (!reqItem.package || !reqItem.range || reqItem.package === pkg) {
        return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid requirement' } } };
      }
    }

    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    
    if (state.releases.some(r => r.ecosystem === ecosystem && r.package === pkg && r.version === version)) {
      return { status: 409, response: { error: { code: 'already_exists', message: 'Release already exists' } } };
    }
    
    state.highest_day = day;
    const release = { ecosystem, package: pkg, version, day, requires };
    state.releases.push(release);
    
    return { status: 201, response: { release } };
  });
});

});

// Advisories endpoint
app.post('/advisories', (req, res) => {
  const caller = authorize(req, res, ['feed']);
  if (!caller) return;

  const ecosystem = validateEcosystem(req, res);
  if (!ecosystem) return;

  handleIdempotentRequest(req, res, () => {
    const { advisory_id, package: pkg, ranges, severity, likelihood, day } = req.body;
    if (!advisory_id || !pkg || !Array.isArray(ranges) || typeof severity !== 'number' || typeof likelihood !== 'number' || typeof day !== 'number') {
      return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }

    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    
    if (state.advisories.some(a => a.advisory_id === advisory_id)) {
      return { status: 409, response: { error: { code: 'already_exists', message: 'Advisory already exists' } } };
    }
    
    state.highest_day = day;
    const advisory = { advisory_id, ecosystem, package: pkg, ranges, severity, likelihood, published_day: day, exploited_day: null };
    state.advisories.push(advisory);
    
    return { status: 201, response: { advisory } };
  });
});

app.post('/advisories/:advisory_id/exploited', (req, res) => {
  const caller = authorize(req, res, ['feed']);
  if (!caller) return;

  handleIdempotentRequest(req, res, () => {
    const { day } = req.body;
    if (typeof day !== 'number') {
        return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }
    
    const advisory = state.advisories.find(a => a.advisory_id === req.params.advisory_id);
    if (!advisory) {
        return { status: 404, response: { error: { code: 'not_found', message: 'Unknown advisory' } } };
    }
    
    if (advisory.exploited_day !== null) {
        return { status: 409, response: { error: { code: 'already_exploited', message: 'Advisory already exploited' } } };
    }
    
    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    state.highest_day = day;
    
    advisory.exploited_day = day;
    return { status: 200, response: { advisory } };
  });
});

// Deployments/scans endpoint
app.post('/deployments/:deployment_id/scans', (req, res) => {
  const caller = authorize(req, res, ['scanner']);
  if (!caller) return;

  handleIdempotentRequest(req, res, () => {
    const { day, packages } = req.body;
    if (typeof day !== 'number' || !Array.isArray(packages)) {
        return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }
    
    // Check for duplicate packages
    const packageNames = packages.map(p => p.package);
    if (new Set(packageNames).size !== packageNames.length) {
        return { status: 422, response: { error: { code: 'validation_failed', message: 'Duplicate packages' } } };
    }

    // Check for unknown releases
    for (const p of packages) {
        if (!state.releases.some(r => r.package === p.package && r.version === p.version)) {
            return { status: 409, response: { error: { code: 'unknown_release', message: 'Unknown release' } } };
        }
    }
    
    const deployment = state.deployments.find(d => d.deployment_id === req.params.deployment_id);
    if (!deployment) {
        return { status: 404, response: { error: { code: 'not_found', message: 'Unknown deployment' } } };
    }
    
    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    state.highest_day = day;
    
    deployment.packages = packages;
    deployment.last_scan_day = day;
    
    return { status: 200, response: { deployment } };
  });
});

app.get('/deployments/:deployment_id', (req, res) => {
    // Team can only access its own deployment
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: { code: 'unauthenticated', message: 'Missing or invalid token' } });
    }
    const token = authHeader.split(' ')[1];
    const caller = state.tokens[token];
    if (!caller) {
      return res.status(401).json({ error: { code: 'unauthenticated', message: 'Unknown token' } });
    }
    
    const deployment = state.deployments.find(d => d.deployment_id === req.params.deployment_id);
    if (!deployment) {
        return res.status(404).json({ error: { code: 'not_found', message: 'Unknown deployment' } });
    }
    
    if (caller.role === 'team' && deployment.team_id !== caller.team_id) {
        return res.status(404).json({ error: { code: 'not_found', message: 'Unknown deployment' } });
    }
    
    res.status(200).json({ deployment });
});

// Yanks endpoint
app.post('/yanks', (req, res) => {
  const caller = authorize(req, res, ['feed']);
  if (!caller) return;

  const ecosystem = validateEcosystem(req, res);
  if (!ecosystem) return;

  handleIdempotentRequest(req, res, () => {
    const { package: pkg, version, day } = req.body;
    if (!pkg || !version || typeof day !== 'number') {
      return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }
    
    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    
    const release = state.releases.find(r => r.ecosystem === ecosystem && r.package === pkg && r.version === version);
    if (!release) {
        return { status: 409, response: { error: { code: 'unknown_release', message: 'Release not found' } } };
    }
    
    if (state.yanks.some(y => y.ecosystem === ecosystem && y.package === pkg && y.version === version)) {
      return { status: 409, response: { error: { code: 'already_yanked', message: 'Release already yanked' } } };
    }
    
    state.highest_day = day;
    const yank = { ecosystem, package: pkg, version, day };
    state.yanks.push(yank);
    
    return { status: 200, response: { yank: { ecosystem, package: pkg, version, day } } };
  });
});

// Freezes endpoint
app.post('/freezes', (req, res) => {
  const caller = authorize(req, res, ['ops', 'team']);
  if (!caller) return;

  handleIdempotentRequest(req, res, () => {
    const { deployment_id, from, until, day } = req.body;
    if (!deployment_id || typeof from !== 'number' || typeof until !== 'number' || typeof day !== 'number') {
      return { status: 422, response: { error: { code: 'validation_failed', message: 'Invalid body' } } };
    }
    
    const deployment = state.deployments.find(d => d.deployment_id === deployment_id);
    if (!deployment) {
        return { status: 404, response: { error: { code: 'not_found', message: 'Unknown deployment' } } };
    }
    
    if (caller.role === 'team' && deployment.team_id !== caller.team_id) {
        return { status: 404, response: { error: { code: 'not_found', message: 'Unknown deployment' } } };
    }
    
    if (day < state.highest_day) {
        return { status: 409, response: { error: { code: 'stale_time', message: 'Stale day' } } };
    }
    state.highest_day = day;
    
    const freeze = { deployment_id, from, until, day };
    state.freezes.push(freeze);
    
    return { status: 201, response: { freeze } };
  });
});

app.get('/summary', (req, res) => {
    const caller = authorize(req, res, ['ops']);
    if (!caller) return;
    
    // Summary calculation
    const summary = {
        day: state.highest_day,
        open_exposures: 0,
        overdue: 0,
        exploited_open: 0,
        risk: 0
    };
    
    res.status(200).json(summary);
});

const path = require('path');

// Dashboard endpoint
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
