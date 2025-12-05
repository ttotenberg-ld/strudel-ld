# LaunchDarkly Integration Guide for Strudel

This document outlines how to use the `flag()` function from `launchdarkly.mjs` to dynamically control various aspects of your Strudel loops.

## The `flag()` Function

The `flag()` function returns a **signal** that reactively reads LaunchDarkly flag values. This makes it compatible with any Strudel method that accepts a pattern or signal.

```javascript
flag(key, defaultValue)
```

- `key` - The LaunchDarkly flag key
- `defaultValue` - Fallback value if the flag is not set

Since `flag()` returns a signal, it integrates seamlessly with Strudel's existing methods.

---

## Current Loop Reference

```javascript
$: n("<0 2 0 4 9 7>*[16,4]").scale("<g:minor eb:major bb:major d:major>")._punchcard()
$: n("<0@2 4@2>*8").scale("<g:minor eb:major bb:major d:major>").trans(-12)._punchcard()

$: s("bd!4, [- sd - sd], [hh*8]")
  .bank("RolandTR909")
  .delay(.2)
  .room(.3)
  ._scope()
```

---

## 1. Melody Speed Control

### Goal
Switch the melody speed between values like `16`, `8`, `4`, etc. via a LaunchDarkly flag.

### Flag: `melodySpeed`
**Type:** JSON Array

**Example Values:**
- `16` - 16 notes per cycle (single speed)
- `8` - 8 notes per cycle  
- `4` - 4 notes per cycle
- `[16, 4]` - Polyphonic: both 16 AND 4 notes per cycle layered together

### Usage Options

#### Option A: Sequential Speed (single speed at a time)

Use `flag()` directly with Strudel's `.fast()` method:

```javascript
$: n("<0 2 0 4 9 7>")
  .fast(flag('melodySpeed', 16))
  .scale("<g:minor eb:major bb:major d:major>")
  ._punchcard()
```

#### Option B: Polyphonic Speed (multiple speeds layered together)

Use `.polySpeed()` for polyphonic timing like mini-notation `*[16,4]`:

```javascript
$: n("<0 2 0 4 9 7>")
  .polySpeed('melodySpeed', [16, 4])
  .scale("<g:minor eb:major bb:major d:major>")
  ._punchcard()
```

**Key difference:**
- `fast(16)` or `fast(flag(...))` - Pattern plays at ONE speed
- `*[16,4]` or `.polySpeed(...)` - Pattern plays at MULTIPLE speeds simultaneously (polyphonic)

The `.polySpeed()` method accepts either:
- A single number (e.g., `16`) - behaves like `fast(16)`
- An array of numbers (e.g., `[16, 4]`) - creates layered polyphony like `*[16,4]`

The flag value is read reactively, so changes in LaunchDarkly take effect immediately.

---

## 2. Drum Effects Control

### Goal
Dynamically adjust drum effects like delay and reverb.

### Flags
| Flag Key | Type | Purpose |
|----------|------|---------|
| `drum-delay` | Number | Delay wet amount (0-1) |
| `drum-room` | Number | Reverb wet amount (0-1) |
| `drum-gain` | Number | Volume multiplier |

### Usage

Use `flag()` directly with Strudel's effect methods:

```javascript
$: s("bd!4, [- sd - sd], [hh*8]")
  .bank("RolandTR909")
  .delay(flag('drum-delay', 0.2))
  .room(flag('drum-room', 0.3))
  .gain(flag('drum-gain', 1))
  ._scope()
```

### Extended Effects

You can control additional effect parameters the same way:

```javascript
$: s("bd!4, [- sd - sd], [hh*8]")
  .bank("RolandTR909")
  .delay(flag('drum-delay', 0.2))
  .delaytime(flag('drum-delaytime', 0.125))
  .delayfeedback(flag('drum-feedback', 0.3))
  .room(flag('drum-room', 0.3))
  .roomsize(flag('drum-roomsize', 2))
  .gain(flag('drum-gain', 1))
  ._scope()
```

---

## 3. Drum Bank Control

### Goal
Dynamically switch between different drum machine banks (e.g., TR-808, TR-909, LinnDrum).

### Flag: `drum-bank`
**Type:** String

**Example Values:**
- `"RolandTR808"` - Classic 808 sounds
- `"RolandTR909"` - Classic 909 sounds
- `"RolandCompurhythm1000"` - CR-1000 sounds
- `"LinnDrum"` - LinnDrum sounds

### Usage

Use `flag()` directly with Strudel's `.bank()` method:

```javascript
$: s("bd!4, [- sd - sd], [hh*8]")
  .bank(flag('drum-bank', 'RolandTR909'))
  .delay(flag('drum-delay', 0.2))
  .room(flag('drum-room', 0.3))
  ._scope()
```

### Alternative: Using `.drumKit()` for Combined Settings

If you want to control both the bank and gain together, use the `.drumKit()` method with a JSON flag:

```javascript
// Flag 'drum-kit-settings' should be a JSON object like: { "bank": "RolandTR808", "gain": 1.2 }
$: s("bd!4, [- sd - sd], [hh*8]")
  .drumKit('drum-kit-settings', { bank: 'RolandTR909', gain: 1 })
  .delay(flag('drum-delay', 0.2))
  .room(flag('drum-room', 0.3))
  ._scope()
```

---

## 4. Bass and Melody Transpose

### Goal
Dynamically transpose bass or melody lines.

### Flag: `bass-transpose`
**Type:** Number (semitones)

### Usage

```javascript
$: n("<0@2 4@2>*8")
  .scale("<g:minor eb:major bb:major d:major>")
  .trans(flag('bass-transpose', -12))
  ._punchcard()
```

---

## 5. Filter Control

### Goal
Dynamically control low-pass and high-pass filters.

### Flags
| Flag Key | Type | Purpose |
|----------|------|---------|
| `lpf-cutoff` | Number | Low-pass filter frequency (Hz) |
| `hpf-cutoff` | Number | High-pass filter frequency (Hz) |
| `filter-resonance` | Number | Filter resonance/Q |

### Usage

```javascript
$: n("<0 2 0 4 9 7>")
  .fast(flag('melody-speed', 16))
  .scale("<g:minor eb:major bb:major d:major>")
  .lpf(flag('lpf-cutoff', 2000))
  .lpq(flag('filter-resonance', 5))
  ._punchcard()
```

---

## 6. Voice Toggle Control

### Goal
Dynamically enable or disable entire voices (drums, melody, bass, etc.) using boolean flags.

### Flags
| Flag Key | Type | Purpose |
|----------|------|---------|
| `drums-enabled` | Boolean | Enable/disable drum track |
| `melody-enabled` | Boolean | Enable/disable melody |
| `bass-enabled` | Boolean | Enable/disable bass line |
| `lead-enabled` | Boolean | Enable/disable lead synth |

### Usage

Use `.toggle()` at the end of any pattern chain to conditionally enable/disable it:

```javascript
// Drums - can be toggled on/off
$: s("bd!4, [- sd - sd], [hh*8]")
  .drumKit('drum-kit-settings', { bank: 'RolandTR808' })
  .toggle('drums-enabled', true)
  ._scope()

// Melody - can be toggled on/off
$: n("<0 2 0 3 4 0 9 8>")
  .polySpeed('melodySpeed', 16)
  .scale(flag('scale', '<g:minor>'))
  .toggle('melody-enabled', true)
  ._punchcard()

// Bass - can be toggled on/off
$: n("<0@2 4@2>*8")
  .scale(flag('scale', '<g:minor>'))
  .trans(-12)
  .toggle('bass-enabled', true)
  ._punchcard()
```

### How It Works

- When the flag is `true` (or truthy), the pattern plays normally
- When the flag is `false` (or falsy), the pattern is completely silenced
- Changes take effect immediately - no need to restart the loop
- The second parameter is the default value if the flag doesn't exist

### LaunchDarkly Flag Setup

Create boolean flags in LaunchDarkly:
- **Flag key:** `drums-enabled`
- **Flag type:** Boolean
- **Variations:** `true` (on), `false` (off)

---

## 7. Complete Example: Full Loop with Flags

Here's how your loop looks using `flag()`, `polySpeed()`, and `toggle()` throughout:

```javascript
// Melody with polyphonic speed control, filter, and toggle
// Flag value is an array like [16, 4] for polyphonic timing
$: n("<0 2 0 4 9 7>")
  .polySpeed('melodySpeed', [16, 4])
  .scale(flag('scale', '<g:minor eb:major bb:major d:major>'))
  .lpf(flag('melodyLpf', 4000))
  .gain(flag('melodyGain', 1))
  .toggle('melody-enabled', true)
  ._punchcard()

// Lead synth with toggle
$: n("<0 2 0 3 4>*16")
  .scale(flag('scale', '<g:minor>'))
  .sound("supersaw")
  .toggle('lead-enabled', true)
  ._punchcard()

// Bass with dynamic transpose and toggle
$: n("<0@2 4@2>*8")
  .scale(flag('scale', '<g:minor eb:major bb:major d:major>'))
  .trans(flag('bass-transpose', -12))
  .gain(flag('bass-gain', 1))
  .toggle('bass-enabled', true)
  ._punchcard()

// Drums with dynamic effects and toggle
$: s("bd!4, [- sd - sd], [hh*8]")
  .drumKit('drum-kit-settings', { bank: 'RolandTR909' })
  .delay(flag('drum-delay', 0.2))
  .room(flag('drum-room', 0.3))
  .gain(flag('drum-gain', 1))
  .toggle('drums-enabled', true)
  ._scope()
```

---

## 8. LaunchDarkly Flag Setup

### Recommended Flags to Create

| Flag Key | Type | Default | Purpose |
|----------|------|---------|---------|
| `melodySpeed` | JSON | `[16, 4]` | Melody note density (array for polyphonic timing) |
| `melody-lpf` | Number | `4000` | Melody filter cutoff |
| `melody-gain` | Number | `1` | Melody volume |
| `bass-transpose` | Number | `-12` | Bass octave shift |
| `bass-gain` | Number | `1` | Bass volume |
| `drum-bank` | String | `"RolandTR909"` | Drum machine bank |
| `drum-delay` | Number | `0.2` | Drum delay amount |
| `drum-room` | Number | `0.3` | Drum reverb amount |
| `drum-gain` | Number | `1` | Drum volume |

### Example Variations in LaunchDarkly

**melodySpeed (with polySpeed):**
- Polyphonic Fast: `[16, 4]` (fast arpeggios + slow melody layered)
- Fast: `[16]` (16 notes per cycle)
- Moderate: `[8]` (8 notes per cycle)
- Polyphonic Moderate: `[8, 2]` (moderate + sparse layered)
- Slow: `[4]` (4 notes per cycle)

**drum-delay:**
- Variation 1: `0` (dry)
- Variation 2: `0.2` (subtle)
- Variation 3: `0.5` (heavy)

**drum-room:**
- Variation 1: `0` (dry)
- Variation 2: `0.3` (small room)
- Variation 3: `0.7` (large hall)

---

## 8. Available Strudel Parameters

These are common parameters you can control with `flag()`:

### Timing
- `.fast(n)` - Speed multiplier
- `.slow(n)` - Slowdown multiplier

### Effects
- `.delay(n)` - Delay wet (0-1)
- `.delaytime(n)` - Delay time in seconds
- `.delayfeedback(n)` - Delay feedback (0-1)
- `.room(n)` - Reverb wet (0-1)
- `.roomsize(n)` - Reverb size

### Filters
- `.lpf(n)` - Low-pass filter frequency
- `.hpf(n)` - High-pass filter frequency
- `.lpq(n)` - Filter resonance

### Dynamics
- `.gain(n)` - Volume
- `.pan(n)` - Stereo position (-1 to 1)
- `.speed(n)` - Playback speed

### Pitch
- `.trans(n)` - Transpose by semitones

---

## 9. Benefits of Using `flag()` Directly

1. **No custom code required** - Works with existing Strudel methods
2. **Reactive updates** - Changes in LaunchDarkly apply immediately
3. **Composable** - Can be used anywhere a pattern/signal is accepted
4. **Simple** - One function to learn, works everywhere

The `flag()` function is all you need to integrate LaunchDarkly with Strudel.
