/** @format */

import { useEffect, useRef, useState } from 'react';

import { callDataDynamic, setState } from '@overseer-studio/sdk';

type MonsterListItem = { index: string; name: string; url: string };
type SavedMonster = { index: string; name: string };
type ListResponse = { count: number; results: MonsterListItem[] };

type ArmorClass = { type: string; value: number };
type Speed = Partial<Record<'walk' | 'fly' | 'swim' | 'climb' | 'burrow' | 'hover', string>>;
type Proficiency = {
  value: number;
  proficiency: { index: string; name: string };
};
type Senses = Record<string, string | number>;
type Usage = {
  type: string;
  times?: number;
  dice?: string;
  min_value?: number;
  rest_types?: string[];
};
type Action = {
  name: string;
  desc: string;
  usage?: Usage;
};

type MonsterDetail = {
  index: string;
  name: string;
  size: string;
  type: string;
  subtype?: string;
  alignment: string;
  armor_class: ArmorClass[];
  hit_points: number;
  hit_dice: string;
  hit_points_roll?: string;
  speed: Speed;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  proficiencies: Proficiency[];
  damage_vulnerabilities: string[];
  damage_resistances: string[];
  damage_immunities: string[];
  condition_immunities: { name: string }[];
  senses: Senses;
  languages: string;
  challenge_rating: number;
  proficiency_bonus: number;
  xp: number;
  special_abilities?: Action[];
  actions?: Action[];
  legendary_actions?: Action[];
  reactions?: Action[];
  image?: string;
};

const ABILITIES: Array<[keyof MonsterDetail, string]> = [
  ['strength', 'STR'],
  ['dexterity', 'DEX'],
  ['constitution', 'CON'],
  ['intelligence', 'INT'],
  ['wisdom', 'WIS'],
  ['charisma', 'CHA'],
];

const SAVE_LABELS: Record<string, string> = {
  str: 'Str',
  dex: 'Dex',
  con: 'Con',
  int: 'Int',
  wis: 'Wis',
  cha: 'Cha',
};

const formatModifier = (score: number) => {
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : `−${Math.abs(mod)}`;
};

const formatChallenge = (cr: number) => {
  if (cr === 0.125) return '1/8';
  if (cr === 0.25) return '1/4';
  if (cr === 0.5) return '1/2';
  return `${cr}`;
};

const formatSpeed = (speed: Speed) => {
  const parts: string[] = [];
  if (speed.walk) parts.push(speed.walk);
  for (const mode of ['burrow', 'climb', 'fly', 'swim', 'hover'] as const) {
    if (speed[mode]) parts.push(`${mode} ${speed[mode]}`);
  }
  return parts.join(', ');
};

const formatArmorClass = (ac: ArmorClass[]) =>
  ac.map(entry => (entry.type ? `${entry.value} (${entry.type})` : `${entry.value}`)).join(', ');

const formatHitPoints = (hp: number, roll?: string, dice?: string) => {
  const expr = roll ?? dice;
  return expr ? `${hp} (${expr})` : `${hp}`;
};

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const formatTypeLine = (m: MonsterDetail) => {
  const subtype = m.subtype ? ` (${m.subtype})` : '';
  return `${titleCase(m.size)} ${m.type}${subtype}, ${m.alignment}`;
};

const formatSenses = (senses: Senses) => {
  const entries = Object.entries(senses);
  const passive = entries.find(([k]) => k === 'passive_perception');
  const others = entries.filter(([k]) => k !== 'passive_perception');
  const parts = others.map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`);
  if (passive) parts.push(`passive Perception ${passive[1]}`);
  return parts.join(', ');
};

const formatProficiencies = (proficiencies: Proficiency[]) => {
  const saves: string[] = [];
  const skills: string[] = [];
  for (const p of proficiencies) {
    const idx = p.proficiency.index;
    const sign = p.value >= 0 ? '+' : '−';
    const abs = Math.abs(p.value);
    if (idx.startsWith('saving-throw-')) {
      const key = idx.replace('saving-throw-', '');
      const label = SAVE_LABELS[key] ?? titleCase(key);
      saves.push(`${label} ${sign}${abs}`);
    } else if (idx.startsWith('skill-')) {
      const skillName = p.proficiency.name.replace(/^Skill:\s*/, '');
      skills.push(`${skillName} ${sign}${abs}`);
    }
  }
  return { saves: saves.join(', '), skills: skills.join(', ') };
};

const formatUsageSuffix = (usage?: Usage) => {
  if (!usage) return '';
  if (usage.type === 'recharge on roll' && usage.min_value !== undefined) {
    return usage.min_value < 6 ? ` (Recharge ${usage.min_value}–6)` : ' (Recharge 6)';
  }
  if (usage.type === 'recharge after rest') {
    const rests = usage.rest_types?.join(' or ') ?? 'rest';
    return ` (Recharges after a ${rests})`;
  }
  if (usage.type === 'per day' && usage.times !== undefined) {
    return ` (${usage.times}/Day)`;
  }
  return '';
};

const Divider = () => <div className="divider" aria-hidden="true" />;

type EntryProps = { entries: Action[] };

const Entries = ({ entries }: EntryProps) => (
  <>
    {entries.map(entry => (
      <p key={entry.name} className="entry">
        <em>
          <strong>
            {entry.name}
            {formatUsageSuffix(entry.usage)}.
          </strong>
        </em>{' '}
        {entry.desc}
      </p>
    ))}
  </>
);

type SectionProps = { title: string; intro?: string; entries: Action[] };

const Section = ({ title, intro, entries }: SectionProps) =>
  entries.length === 0 ? null : (
    <section className="section">
      <h3>{title}</h3>
      <div className="section-rule" aria-hidden="true" />
      {intro && <p className="entry intro">{intro}</p>}
      <Entries entries={entries} />
    </section>
  );

type TraitProps = { label: string; value?: string | number };

const Trait = ({ label, value }: TraitProps) => {
  if (value === undefined || value === null || value === '') return null;
  return (
    <p className="trait">
      <strong>{label}</strong> {value}
    </p>
  );
};

const Statblock = ({ monster }: { monster: MonsterDetail }) => {
  const { saves, skills } = formatProficiencies(monster.proficiencies);
  const damageVuln = monster.damage_vulnerabilities.join(', ');
  const damageRes = monster.damage_resistances.join(', ');
  const damageImm = monster.damage_immunities.join(', ');
  const condImm = monster.condition_immunities.map(c => c.name).join(', ');
  const senses = formatSenses(monster.senses);
  const challenge = `${formatChallenge(monster.challenge_rating)} (${monster.xp.toLocaleString()} XP)`;
  const profBonus = `+${monster.proficiency_bonus}`;

  const legendaryIntro =
    monster.legendary_actions && monster.legendary_actions.length > 0
      ? `The ${monster.name.toLowerCase()} can take 3 legendary actions, choosing from the options below. Only one legendary action option can be used at a time and only at the end of another creature's turn. The ${monster.name.toLowerCase()} regains spent legendary actions at the start of its turn.`
      : undefined;

  return (
    <article className="statblock">
      <header className="title-block">
        <h2>{monster.name}</h2>
        <p className="subtitle">{formatTypeLine(monster)}</p>
      </header>

      <Divider />

      <div className="top-stats">
        <Trait label="Armor Class" value={formatArmorClass(monster.armor_class)} />
        <Trait
          label="Hit Points"
          value={formatHitPoints(monster.hit_points, monster.hit_points_roll, monster.hit_dice)}
        />
        <Trait label="Speed" value={formatSpeed(monster.speed)} />
      </div>

      <Divider />

      <div className="abilities">
        {ABILITIES.map(([key, label]) => {
          const score = monster[key] as number;
          return (
            <div key={key} className="ability">
              <div className="ability-label">{label}</div>
              <div className="ability-value">
                {score} ({formatModifier(score)})
              </div>
            </div>
          );
        })}
      </div>

      <Divider />

      <div className="traits">
        <Trait label="Saving Throws" value={saves} />
        <Trait label="Skills" value={skills} />
        <Trait label="Damage Vulnerabilities" value={damageVuln} />
        <Trait label="Damage Resistances" value={damageRes} />
        <Trait label="Damage Immunities" value={damageImm} />
        <Trait label="Condition Immunities" value={condImm} />
        <Trait label="Senses" value={senses} />
        <Trait label="Languages" value={monster.languages || '—'} />
        <Trait label="Challenge" value={challenge} />
        <Trait label="Proficiency Bonus" value={profBonus} />
      </div>

      {monster.special_abilities && monster.special_abilities.length > 0 && (
        <>
          <Divider />
          <div className="entries">
            <Entries entries={monster.special_abilities} />
          </div>
        </>
      )}

      <Section title="Actions" entries={monster.actions ?? []} />
      <Section title="Reactions" entries={monster.reactions ?? []} />
      <Section
        title="Legendary Actions"
        intro={legendaryIntro}
        entries={monster.legendary_actions ?? []}
      />
    </article>
  );
};

type AppProps = { initialState?: Record<string, unknown> | null };

const App = ({ initialState }: AppProps) => {
  const [query, setQuery] = useState('');
  const [allMonsters, setAllMonsters] = useState<MonsterListItem[]>([]);
  const [suggestions, setSuggestions] = useState<MonsterListItem[]>([]);
  const [monster, setMonster] = useState<MonsterDetail | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const userTypedRef = useRef(false);

  useEffect(() => {
    callDataDynamic('@overseer/dnd5e-srd:monsters', 'list').then(res => {
      const { results } = res as ListResponse;
      setAllMonsters(results ?? []);
    });
  }, []);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    const matches = allMonsters.filter(m => m.name.toLowerCase().includes(q)).slice(0, 8);
    setSuggestions(matches);
    setOpen(userTypedRef.current && matches.length > 0);
  }, [query, allMonsters]);

  useEffect(() => {
    const saved = initialState?.selected as SavedMonster | undefined;
    if (saved?.index && saved?.name) {
      select({ index: saved.index, name: saved.name, url: '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const select = async (item: MonsterListItem) => {
    setQuery(item.name);
    setOpen(false);
    setLoading(true);
    try {
      const detail = (await callDataDynamic('@overseer/dnd5e-srd:monsters', 'get', {
        index: item.index,
      })) as MonsterDetail;
      setMonster(detail);
      setState<SavedMonster>('selected', { index: item.index, name: item.name });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="search-wrapper" ref={wrapperRef}>
        <input
          type="text"
          placeholder="Search monsters…"
          value={query}
          onChange={e => {
            userTypedRef.current = true;
            setQuery(e.target.value);
          }}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
        />
        {open && (
          <ul className="suggestions">
            {suggestions.map(m => (
              <li key={m.index} onMouseDown={() => select(m)}>
                {m.name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {loading && <p className="status">Loading…</p>}

      {monster && !loading && <Statblock monster={monster} />}
    </div>
  );
};

export default App;
