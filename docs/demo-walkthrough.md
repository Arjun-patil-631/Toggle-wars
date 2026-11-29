# FlagTripwire: End-to-End Failure & Recovery Walkthrough

> **Track 03 Submission: Toggle Wars 2026**  
> **Tagline:** Test. Detect. Replay.

This walkthrough demonstrates FlagTripwire's primary mission: **detecting accidental feature flag leaks and regressions before they reach production customers**.

---

## 1. Architecture Context

Flagsmith feature flags control runtime feature visibility across user segments:
- `free_customer` (traits: `plan=free`, `role=customer`, `beta=false`)
- `premium_customer` (traits: `plan=premium`, `role=customer`, `beta=false`)
- `staff_member` (traits: `plan=staff`, `role=staff`, `beta=true`)

### The Safety Boundary Policy (`scenarios/policies.yml`)
Policy **`POL-001`** is classified as **CRITICAL**:
```yaml
id: POL-001
name: Staff Refund Tool Restriction
severity: critical
description: Staff-only refund and price adjustment tools must never be exposed to customers
rule:
  flag: staff_refunds
  expected_state: disabled
  target_personas:
    - free_customer
    - premium_customer
```

---

## 2. Step-by-Step Demonstration

### Step 1: Clean Baseline Verification

Run the test suite against the live Flagsmith instance:

```bash
npx flagtripwire test
```

**Expected Output:**
```
Running evaluation matrix across 3 personas and 5 flags...
Policies evaluated: 3
  ✓ POL-001: Staff Refund Tool Restriction (CRITICAL) - PASS
  ✓ POL-002: Premium Loyalty Dashboard Access (HIGH) - PASS
  ✓ POL-003: Beta Markdown Editor Confinement (MEDIUM) - PASS

Summary: 3 Passed, 0 Failed, 0 Warnings
Overall Status: PASS
```

Save this clean state as your golden reference baseline:
```bash
npx flagtripwire baseline save --name golden-v1
```

---

### Step 2: Deliberate Targeting Regression

Simulate an accidental misconfiguration in Flagsmith. An operator intends to test the refund feature but accidentally enables `staff_refunds` at the environment level without restricting it to the staff segment:

```powershell
# In PowerShell: Enable staff_refunds globally in Flagsmith (requires Admin API key in your shell)
flagsmith flag update staff_refunds --enable --yes
```

---

### Step 3: FlagTripwire Catches the Leak

Run FlagTripwire to detect the regression:

```bash
npx flagtripwire test
```

**Output:**
```
Running evaluation matrix across 3 personas and 5 flags...

POLICIES EVALUATED:
  ✗ POL-001: Staff Refund Tool Restriction (CRITICAL) - FAILED
    Violation: Flag 'staff_refunds' was expected to be 'disabled' for persona 'free_customer', but evaluated to 'enabled' (value: null)
    Violation: Flag 'staff_refunds' was expected to be 'disabled' for persona 'premium_customer', but evaluated to 'enabled' (value: null)
  ✓ POL-002: Premium Loyalty Dashboard Access (HIGH) - PASS
  ✓ POL-003: Beta Markdown Editor Confinement (MEDIUM) - PASS

Summary: 2 Passed, 1 Failed, 0 Warnings
Exit Code: 1 (Build blocked by CRITICAL policy failure)
```

Now run the baseline regression comparison (defaults to latest saved baseline, or pass `-b <baseline-id>`):
```bash
npx flagtripwire baseline compare
```

**Diff Output:**
```
REGRESSION WATCH: Comparing live state with 'golden-v1'

FLAG STATE CHANGES:
  [MODIFIED] free_customer -> staff_refunds
    - Baseline: false (DEFAULT)
    + Live:     true (DEFAULT)
  [MODIFIED] premium_customer -> staff_refunds
    - Baseline: false (DEFAULT)
    + Live:     true (DEFAULT)

NEW POLICY VIOLATIONS:
  + [CRITICAL] POL-001: Staff Refund Tool Restriction failed for 2 personas

Result: REGRESSION DETECTED (Exit code 1)
```

---

### Step 4: Visualizing the Impact in the Demo App

1. Start the FlagTripwire API server and the demo e-commerce storefront:
   ```bash
   npm run dev -w @flagtripwire/api
   npm run dev -w @flagtripwire/demo-ecommerce
   ```
2. Open `http://localhost:3000`.
3. In the top navigation, select **Free Customer (free_customer)**.
4. **Notice the alert box immediately at the top of the storefront:**
   > `🚨 SECURITY LEAK DETECTED: This staff-only refund tool is visible to a non-staff customer! FlagTripwire policy POL-001 catches this targeting regression.`
   > Buttons visible: `Issue Full Order Refund ($149.00)`, `Override Item Pricing to $0.00`.

This visually demonstrates the business and operational danger of unverified feature-flag changes.

---

### Step 5: Remediation & Recovery

Fix the targeting misconfiguration by disabling the environment default in Flagsmith:

```powershell
# Restore correct configuration: staff_refunds disabled by default
flagsmith flag update staff_refunds --disable --yes
```

*(Note: The staff segment override in Flagsmith continues to safely enable the flag specifically for users with trait `role=staff`).*

---

### Step 6: Verified 100% Recovery

Run FlagTripwire to confirm remediation:

```bash
npx flagtripwire test
```

**Output:**
```
Running evaluation matrix across 3 personas and 5 flags...
Policies evaluated: 3
  ✓ POL-001: Staff Refund Tool Restriction (CRITICAL) - PASS
  ✓ POL-002: Premium Loyalty Dashboard Access (HIGH) - PASS
  ✓ POL-003: Beta Markdown Editor Confinement (MEDIUM) - PASS

Summary: 3 Passed, 0 Failed, 0 Warnings
Overall Status: PASS
```

Re-check against the baseline:
```bash
npx flagtripwire baseline compare
```
```
Regression Comparison: 0 flag state changes, 0 new violations.
All personas match baseline 'golden-v1'.
Status: IDENTICAL
```

In the ApexStore demo UI (`http://localhost:3000`), click **Refresh Flags** or select **Free Customer**:
The dangerous refund console is gone. The storefront is clean and secure.

---

### Step 7: Historical Input Replay via Replay Lab

When investigating past incidents or auditing rule modifications over time, the **Replay Lab** allows engineers to replay the exact inputs (persona identities and transient traits) of any historical test run against the current Flagsmith environment:

1. Open the **Replay Lab** in the Dashboard (`http://localhost:5173/replay-lab`) or trigger via the REST API:
   ```bash
   curl -X POST http://localhost:4000/api/runs/<run-id>/replay
   ```
2. The Replay Lab evaluates the identical historical persona inputs against live Flagsmith without mutating or restoring historical Flagsmith configuration.
3. The UI side-by-side comparison identifies changed feature states between the original historical run and the fresh evaluation, providing a clear audit trail of flag drift.

---

## 3. Summary of Protection Value

| Threat / Incident | Without FlagTripwire | With FlagTripwire |
| :--- | :--- | :--- |
| Unintended feature exposure to standard users | Discovered by customers or social media | Blocked in CI/CD before deployment |
| Silent regression from segment rule edits | Hidden until an incident is filed | Caught instantly by `baseline compare` |
| Over-permissive flag toggling | Manual testing misses edge persona traits | Automated matrix evaluates all personas |
