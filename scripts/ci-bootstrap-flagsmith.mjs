/**
 * CI Bootstrap Script for Self-Hosted Flagsmith
 * Initializes a fresh Flagsmith instance with an admin user, organisation,
 * project, Development environment, 5 feature flags, 3 segments, and segment overrides.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const API_URL = process.env.FLAGSMITH_API_URL || 'http://localhost:8000';
const BASE_V1 = `${API_URL.replace(/\/+$/, '')}/api/v1`;

async function request(path, options = {}) {
  const res = await fetch(`${BASE_V1}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`Flagsmith API ${options.method || 'GET'} ${path} failed (${res.status}): ${text}`);
  }
  return data;
}

async function main() {
  console.log('Bootstrapping fresh Flagsmith instance for CI integration tests...');

  // 1. Register initial CI user
  const ciPassword = `CiPass_${Date.now()}_${Math.random().toString(36).slice(2, 10)}!`;
  const userRes = await request('/auth/users/', {
    method: 'POST',
    body: JSON.stringify({
      email: 'ci-runner@flagtripwire.local',
      first_name: 'CI',
      last_name: 'Runner',
      password: ciPassword,
      re_password: ciPassword
    })
  });

  // Obtain auth token
  const loginRes = await request('/auth/login/', {
    method: 'POST',
    body: JSON.stringify({
      email: 'ci-runner@flagtripwire.local',
      password: ciPassword
    })
  });
  const authHeader = { Authorization: `Token ${loginRes.key}` };
  console.log(`✓ Registered CI user (id=${userRes.id ?? 'ok'})`);

  // 2. Create Organisation
  const org = await request('/organisations/', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ name: 'FlagTripwire CI' })
  });
  console.log(`✓ Created organisation: ${org.name} (id=${org.id})`);

  // 3. Create Master API Key for Flagsmith CLI admin commands
  const masterKeyRes = await request(`/organisations/${org.id}/master-api-keys/`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ name: 'Flagsmith CI CLI', is_admin: true })
  });
  const adminKey = masterKeyRes.key;

  // 4. Create Project
  const project = await request('/projects/', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      name: 'ECommerce Demo',
      organisation: org.id
    })
  });
  console.log(`✓ Created project: ${project.name} (id=${project.id})`);

  // 5. Find or create Development environment
  const envsRes = await request(`/environments/?project=${project.id}`, {
    headers: authHeader
  });
  const envs = Array.isArray(envsRes) ? envsRes : envsRes.results || [];
  let devEnv = envs.find((e) => e.name === 'Development');
  if (!devEnv) {
    devEnv = await request('/environments/', {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({ name: 'Development', project: project.id })
    });
  }
  const envKey = devEnv.api_key;
  console.log(`✓ Using environment: ${devEnv.name}`);

  // 6. Create 5 Feature Flags (all default disabled)
  const flagNames = [
    'new_checkout',
    'ai_recommendations',
    'premium_dashboard',
    'staff_refunds',
    'beta_editor'
  ];
  for (const name of flagNames) {
    await request(`/projects/${project.id}/features/`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        name,
        type: 'STANDARD',
        default_enabled: false
      })
    });
    console.log(`  ✓ Created feature flag: ${name}`);
  }

  // 7. Create 3 Segments
  const segments = [
    {
      name: 'Premium Users',
      rules: [
        {
          type: 'ALL',
          rules: [],
          conditions: [{ property: 'plan', operator: 'EQUAL', value: 'premium' }]
        }
      ]
    },
    {
      name: 'Staff',
      rules: [
        {
          type: 'ALL',
          rules: [],
          conditions: [{ property: 'role', operator: 'EQUAL', value: 'staff' }]
        }
      ]
    },
    {
      name: 'Beta Testers',
      rules: [
        {
          type: 'ALL',
          rules: [],
          conditions: [{ property: 'beta', operator: 'EQUAL', value: 'true' }]
        }
      ]
    }
  ];

  for (const seg of segments) {
    await request(`/projects/${project.id}/segments/`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        name: seg.name,
        project: project.id,
        rules: seg.rules
      })
    });
    console.log(`  ✓ Created segment: ${seg.name}`);
  }

  // 8. Apply Segment Overrides via Flagsmith CLI v2
  const cliEnv = {
    ...process.env,
    FLAGSMITH_API_URL: API_URL,
    FLAGSMITH_API_KEY_localhost_8000: adminKey
  };

  const overrides = [
    { feature: 'new_checkout', segment: 'Premium Users' },
    { feature: 'ai_recommendations', segment: 'Premium Users' },
    { feature: 'premium_dashboard', segment: 'Premium Users' },
    { feature: 'new_checkout', segment: 'Staff' },
    { feature: 'staff_refunds', segment: 'Staff' },
    { feature: 'beta_editor', segment: 'Beta Testers' }
  ];

  for (const ov of overrides) {
    execFileSync(
      'flagsmith',
      [
        'flag',
        'update',
        ov.feature,
        '--enable',
        '--segment',
        ov.segment,
        '-p',
        String(project.id),
        '-e',
        envKey,
        '--yes'
      ],
      { env: cliEnv, stdio: 'pipe' }
    );
    console.log(`  ✓ Enabled ${ov.feature} for segment "${ov.segment}"`);
  }

  // Write root .env for CLI and local runs
  fs.writeFileSync(
    '.env',
    `FLAGSMITH_API_URL=${API_URL}\nFLAGSMITH_ENVIRONMENT_KEY=${envKey}\nFLAGSMITH_INTEGRATION=true\n`
  );
  console.log('✓ Wrote .env with test environment keys');

  // Export environment key to GitHub Actions if running in CI
  if (process.env.GITHUB_ENV) {
    console.log(`::add-mask::${envKey}`);
    fs.appendFileSync(process.env.GITHUB_ENV, `FLAGSMITH_ENVIRONMENT_KEY=${envKey}\n`);
    fs.appendFileSync(process.env.GITHUB_ENV, `FLAGSMITH_API_URL=${API_URL}\n`);
    fs.appendFileSync(process.env.GITHUB_ENV, `FLAGSMITH_INTEGRATION=true\n`);
    console.log('✓ Exported FLAGSMITH_ENVIRONMENT_KEY and FLAGSMITH_INTEGRATION=true to GITHUB_ENV');
  }

  console.log('Flagsmith CI bootstrap complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
