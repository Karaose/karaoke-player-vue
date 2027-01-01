export interface PianoInstrumentOption {
  label: string;
  value: string;
  bank: number;
  program: number;
}

export const DEFAULT_PIANO_CUE_INSTRUMENT = "0:0";

export const GENERAL_MIDI_INSTRUMENTS: readonly string[] = [
  "Acoustic Grand Piano", "Bright Acoustic Piano", "Electric Grand Piano", "Honky-tonk Piano",
  "Electric Piano 1", "Electric Piano 2", "Harpsichord", "Clavinet",
  "Celesta", "Glockenspiel", "Music Box", "Vibraphone",
  "Marimba", "Xylophone", "Tubular Bells", "Dulcimer",
  "Drawbar Organ", "Percussive Organ", "Rock Organ", "Church Organ",
  "Reed Organ", "Accordion", "Harmonica", "Tango Accordion",
  "Acoustic Guitar (nylon)", "Acoustic Guitar (steel)", "Electric Guitar (jazz)", "Electric Guitar (clean)",
  "Electric Guitar (muted)", "Overdriven Guitar", "Distortion Guitar", "Guitar Harmonics",
  "Acoustic Bass", "Electric Bass (finger)", "Electric Bass (pick)", "Fretless Bass",
  "Slap Bass 1", "Slap Bass 2", "Synth Bass 1", "Synth Bass 2",
  "Violin", "Viola", "Cello", "Contrabass",
  "Tremolo Strings", "Pizzicato Strings", "Orchestral Harp", "Timpani",
  "String Ensemble 1", "String Ensemble 2", "Synth Strings 1", "Synth Strings 2",
  "Choir Aahs", "Voice Oohs", "Synth Voice", "Orchestra Hit",
  "Trumpet", "Trombone", "Tuba", "Muted Trumpet",
  "French Horn", "Brass Section", "Synth Brass 1", "Synth Brass 2",
  "Soprano Sax", "Alto Sax", "Tenor Sax", "Baritone Sax",
  "Oboe", "English Horn", "Bassoon", "Clarinet",
  "Piccolo", "Flute", "Recorder", "Pan Flute",
  "Blown Bottle", "Shakuhachi", "Whistle", "Ocarina",
  "Lead 1 (square)", "Lead 2 (sawtooth)", "Lead 3 (calliope)", "Lead 4 (chiff)",
  "Lead 5 (charang)", "Lead 6 (voice)", "Lead 7 (fifths)", "Lead 8 (bass + lead)",
  "Pad 1 (new age)", "Pad 2 (warm)", "Pad 3 (polysynth)", "Pad 4 (choir)",
  "Pad 5 (bowed)", "Pad 6 (metallic)", "Pad 7 (halo)", "Pad 8 (sweep)",
  "FX 1 (rain)", "FX 2 (soundtrack)", "FX 3 (crystal)", "FX 4 (atmosphere)",
  "FX 5 (brightness)", "FX 6 (goblins)", "FX 7 (echoes)", "FX 8 (sci-fi)",
  "Sitar", "Banjo", "Shamisen", "Koto",
  "Kalimba", "Bag pipe", "Fiddle", "Shanai",
  "Tinkle Bell", "Agogo", "Steel Drums", "Woodblock",
  "Taiko Drum", "Melodic Tom", "Synth Drum", "Reverse Cymbal",
  "Guitar Fret Noise", "Breath Noise", "Seashore", "Bird Tweet",
  "Telephone Ring", "Helicopter", "Applause", "Gunshot",
];

export function formatPianoInstrumentValue(
  bank: number,
  program: number,
): string {
  return `${bank}:${program}`;
}

export function parsePianoInstrument(value: string): {
  bank: number;
  program: number;
} {
  const parts = value.split(":");

  if (parts.length !== 2) {
    return { bank: 0, program: 0 };
  }

  const bank = Math.max(0, Math.min(127, Number(parts[0]) || 0));
  const program = Math.max(0, Math.min(127, Number(parts[1]) || 0));

  return { bank, program };
}

export function restorePianoInstrument(value: unknown): string {
  if (typeof value !== "string" || !/^\d{1,3}:\d{1,3}$/.test(value)) {
    return DEFAULT_PIANO_CUE_INSTRUMENT;
  }

  const { bank, program } = parsePianoInstrument(value);

  return formatPianoInstrumentValue(bank, program);
}

export function defaultPianoInstrumentOptions(): PianoInstrumentOption[] {
  return GENERAL_MIDI_INSTRUMENTS.map((name, program) => {
    return {
      label: `${String(program).padStart(3, "0")} - ${name}`,
      value: formatPianoInstrumentValue(0, program),
      bank: 0,
      program,
    };
  });
}

export function buildPresetOptions(
  presetList: { presetName: string; bank: number; program: number }[],
): PianoInstrumentOption[] {
  const options: PianoInstrumentOption[] = [];
  const seen = new Set<string>();

  for (const patch of presetList) {
    if (patch.bank === 128) {
      continue;
    }

    const value = formatPianoInstrumentValue(patch.bank, patch.program);

    if (seen.has(value)) {
      continue;
    }

    seen.add(value);
    const bankSuffix = patch.bank !== 0 ? ` [B${patch.bank}]` : "";
    options.push({
      label: `${String(patch.program).padStart(3, "0")} - ${patch.presetName}${bankSuffix}`,
      value,
      bank: patch.bank,
      program: patch.program,
    });
  }

  return options.sort((a, b) => {
    return a.program - b.program || a.bank - b.bank;
  });
}
