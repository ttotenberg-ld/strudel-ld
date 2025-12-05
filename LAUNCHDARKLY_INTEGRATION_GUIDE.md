# LaunchDarkly Integration Guide for Strudel

This document outlines how to use the LaunchDarkly integration from `launchdarkly.mjs` to dynamically control various aspects of your Strudel loops.

## The `flag()` Function

The `flag()` function returns a **Pattern** that reactively reads LaunchDarkly flag values. This makes it compatible with any Strudel method that accepts a pattern.

```javascript
flag(key, defaultValue)
```

- `key` - The LaunchDarkly flag key
- `defaultValue` - Fallback value if the flag is not set

Since `flag()` returns a Pattern, it integrates seamlessly with Strudel's existing methods.

### Mini-Notation Support

The `flag()` function automatically detects and parses mini-notation in string flag values. If your flag contains characters like `<>`, `[]`, `*`, `!`, `@`, or `,`, it will be parsed as a mini-notation pattern.

```javascript
// Flag 'scale' can contain mini-notation like "<g:minor eb:major bb:major>"
// This will be automatically parsed and cycle through the scales
$: n("<0 2 4>")
  .scale(flag('scale', '<g:minor>'))
```

---

## Current Loop Reference

This is the default code that loads in the Strudel REPL with LaunchDarkly integration:

```javascript
setcpm(100/4)

$: n("<0 2 0 3 4 0 9 8>")
  .polySpeed('melodySpeed', 16)
  .scale(flag('scale', '<g:minor>'))
  .toggle('melody-enabled', true)
  ._punchcard()

$: n("<0 2 0 3 4>*16")
  .scale(flag('scale', '<g:minor>'))
  .leadSound('leadSynthSettings', { sound: 'supersaw' })
  .toggle('lead-enabled', true)
  ._punchcard()

$: n("<0@2 4@2>*8")
  .scale(flag('scale', '<g:minor>'))
  .trans(-12)
  .toggle('bass-enabled', true)
  ._punchcard()

$: s("bd!4, [- sd - sd], [hh*8]")
  .drumKit('drum-kit-settings', { bank: 'RolandTR808' })
  .toggle('drums-enabled', true)
  ._scope()
```

---

## 1. Melody Speed Control

### Goal
Switch the melody speed between values like `16`, `8`, `4`, etc. via a LaunchDarkly flag.

### Flag: `melodySpeed`
**Type:** JSON Array or Number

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

## 3. Drum Kit Control

### Goal
Dynamically switch between different drum machine banks and apply combined settings.

### Flag: `drum-kit-settings`
**Type:** JSON Object

**Example Value:**
```json
{
  "bank": "RolandTR808",
  "gain": 1.2,
  "delay": 0.2,
  "room": 0.3
}
```

### Supported Properties
| Property | Type | Purpose |
|----------|------|---------|
| `bank` | String | Drum machine bank (e.g., 'RolandTR808', 'RolandTR909', 'LinnDrum') |
| `gain` | Number | Volume multiplier (default: 1) |
| `delay` | Number | Delay amount (0-1) |
| `room` | Number | Reverb amount (0-1) |
| ...any other | Various | Any Strudel audio effect property |

### Usage

```javascript
$: s("bd!4, [- sd - sd], [hh*8]")
  .drumKit('drum-kit-settings', { bank: 'RolandTR808', gain: 1 })
  ._scope()
```

### Alternative: Using `flag()` with `.bank()`

For simpler control of just the drum bank:

```javascript
$: s("bd!4, [- sd - sd], [hh*8]")
  .bank(flag('drum-bank', 'RolandTR909'))
  .delay(flag('drum-delay', 0.2))
  .room(flag('drum-room', 0.3))
  ._scope()
```

---

## 4. Bass Sound Control

### Goal
Dynamically control bass synth settings including sound source, filter, and gain.

### Flag: `bass-sound-settings`
**Type:** JSON Object

**Example Value:**
```json
{
  "sound": "gm_synth_bass_2",
  "lpf": 1800,
  "gain": 1.2
}
```

### Supported Properties
| Property | Type | Purpose |
|----------|------|---------|
| `sound` | String | Sound/synth name (e.g., 'gm_synth_bass_2', 'sawtooth') |
| `lpf` | Number | Low-pass filter cutoff frequency (Hz) |
| `gain` | Number | Volume multiplier (default: 1) |
| ...any other | Various | Any Strudel audio effect property |

### Usage

```javascript
$: note("e2 f2 g2 a2")
  .bassSound('bass-sound-settings', { sound: 'gm_synth_bass_2', lpf: 1800, gain: 1 })
  ._punchcard()
```

### How It Works

The `.bassSound()` method:
1. Reads the flag value dynamically on each trigger
2. Parses JSON if the flag value is a string
3. Applies the `sound` property as the `s` (sound source)
4. Multiplies gain values (preserving existing gain)
5. Applies any additional effect properties

---

## 5. Lead Synth Control

### Goal
Dynamically control lead synthesizer settings including sound source, filter, resonance, and gain.

### Flag: `leadSynthSettings`
**Type:** JSON Object

**Example Value:**
```json
{
  "sound": "sawtooth",
  "lpf": 2000,
  "lpq": 5,
  "gain": 0.8
}
```

### Supported Properties
| Property | Type | Purpose |
|----------|------|---------|
| `sound` | String | Sound/synth name (e.g., 'sawtooth', 'supersaw', 'gm_lead_2_sawtooth') |
| `lpf` | Number | Low-pass filter cutoff frequency (Hz) |
| `lpq` | Number | Filter resonance/Q |
| `gain` | Number | Volume multiplier (default: 1) |
| ...any other | Various | Any Strudel audio effect property |

### Usage

```javascript
$: note("c4 e4 g4 b4")
  .leadSound('leadSynthSettings', { sound: 'sawtooth', lpf: 300, lpq: 0, gain: 1 })
  ._punchcard()
```

### How It Works

The `.leadSound()` method:
1. Reads the flag value dynamically on each trigger
2. Parses JSON if the flag value is a string
3. Applies the `sound` property as the `s` (sound source)
4. Applies `lpf` and `lpq` filter settings if provided
5. Multiplies gain values (preserving existing gain)
6. Applies any additional effect properties

---

## 6. Bass and Melody Transpose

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

## 7. Filter Control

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

## 8. Voice Toggle Control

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

## 9. Complete Example: Full Loop with Flags

Here's how your loop looks using all the LaunchDarkly features:

```javascript
setcpm(100/4)

// Melody with polyphonic speed control, filter, and toggle
$: n("<0 2 0 3 4 0 9 8>")
  .polySpeed('melodySpeed', 16)
  .scale(flag('scale', '<g:minor>'))
  .lpf(flag('melodyLpf', 4000))
  .gain(flag('melodyGain', 1))
  .toggle('melody-enabled', true)
  ._punchcard()

// Lead synth with sound settings and toggle
$: n("<0 2 0 3 4>*16")
  .scale(flag('scale', '<g:minor>'))
  .leadSound('leadSynthSettings', { sound: 'supersaw' })
  .toggle('lead-enabled', true)
  ._punchcard()

// Bass with dynamic transpose and toggle
$: n("<0@2 4@2>*8")
  .scale(flag('scale', '<g:minor>'))
  .trans(flag('bass-transpose', -12))
  .bassSound('bass-sound-settings', { sound: 'gm_synth_bass_2', lpf: 1800 })
  .toggle('bass-enabled', true)
  ._punchcard()

// Drums with kit settings and toggle
$: s("bd!4, [- sd - sd], [hh*8]")
  .drumKit('drum-kit-settings', { bank: 'RolandTR808' })
  .delay(flag('drum-delay', 0.2))
  .room(flag('drum-room', 0.3))
  .toggle('drums-enabled', true)
  ._scope()
```

---

## 10. LaunchDarkly Flag Setup

### Recommended Flags to Create

| Flag Key | Type | Default | Purpose |
|----------|------|---------|---------|
| `scale` | String | `"<g:minor>"` | Musical scale (supports mini-notation) |
| `melodySpeed` | JSON | `[16, 4]` | Melody note density (array for polyphonic timing) |
| `melodyLpf` | Number | `4000` | Melody filter cutoff |
| `melodyGain` | Number | `1` | Melody volume |
| `melody-enabled` | Boolean | `true` | Enable/disable melody |
| `leadSynthSettings` | JSON | `{"sound": "supersaw"}` | Lead synth configuration |
| `lead-enabled` | Boolean | `true` | Enable/disable lead synth |
| `bass-transpose` | Number | `-12` | Bass octave shift |
| `bass-sound-settings` | JSON | `{"sound": "gm_synth_bass_2", "lpf": 1800}` | Bass sound configuration |
| `bass-enabled` | Boolean | `true` | Enable/disable bass |
| `drum-kit-settings` | JSON | `{"bank": "RolandTR808"}` | Drum kit configuration |
| `drum-delay` | Number | `0.2` | Drum delay amount |
| `drum-room` | Number | `0.3` | Drum reverb amount |
| `drums-enabled` | Boolean | `true` | Enable/disable drums |

### Example Variations in LaunchDarkly

**scale (with mini-notation):**
- Single scale: `"g:minor"`
- Cycling scales: `"<g:minor eb:major bb:major d:major>"`

**melodySpeed (with polySpeed):**
- Polyphonic Fast: `[16, 4]` (fast arpeggios + slow melody layered)
- Fast: `[16]` (16 notes per cycle)
- Moderate: `[8]` (8 notes per cycle)
- Polyphonic Moderate: `[8, 2]` (moderate + sparse layered)
- Slow: `[4]` (4 notes per cycle)

**drum-kit-settings:**
- TR-808: `{"bank": "RolandTR808", "gain": 1}`
- TR-909: `{"bank": "RolandTR909", "gain": 1.2}`
- With effects: `{"bank": "RolandTR808", "delay": 0.3, "room": 0.4}`

**leadSynthSettings:**
- Supersaw: `{"sound": "supersaw", "gain": 0.8}`
- Filtered saw: `{"sound": "sawtooth", "lpf": 2000, "lpq": 5}`

---

## 11. Available Strudel Parameters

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

## 12. Custom Pattern Methods Summary

These are the custom methods added by the LaunchDarkly integration:

| Method | Purpose | Flag Type |
|--------|---------|-----------|
| `.polySpeed(flagKey, default)` | Polyphonic speed control (like `*[a,b]`) | Number or Array |
| `.drumKit(flagKey, default)` | Combined drum bank + effects | JSON Object |
| `.bassSound(flagKey, default)` | Bass synth configuration | JSON Object |
| `.leadSound(flagKey, default)` | Lead synth configuration | JSON Object |
| `.toggle(flagKey, default)` | Enable/disable pattern | Boolean |

---

## 13. Benefits of This Integration

1. **Reactive updates** - Changes in LaunchDarkly apply immediately without restarting
2. **Composable** - `flag()` works anywhere a pattern is accepted
3. **Mini-notation support** - Flag values can contain Strudel mini-notation
4. **Combined settings** - Methods like `.drumKit()` and `.leadSound()` bundle related settings
5. **Toggle control** - Easily enable/disable entire voices for A/B testing
