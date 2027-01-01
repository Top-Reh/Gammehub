import { useState } from 'react';
import { clockOptions } from '../format';
import { resetDisplaySettings, saveDisplaySettings, useDisplaySettings } from './display';
import { SettingsBox } from './SettingsCard';
import Switch, { Choice } from './Switch';

// 19:00 today, to show what a clock setting looks like.
const example = () => {
  const d = new Date();
  d.setHours(19, 0, 0, 0);
  return d;
};

// Settings > Display — kept on this device only.
export default function DisplaySettings() {
  const settings = useDisplaySettings();
  const [note, setNote] = useState('');
  const change = (changes) => {
    saveDisplaySettings(changes);
    setNote('Saved on this device');
  };
  const sample = example().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', ...clockOptions() });

  return (
    <>
      <SettingsBox title="Time and text" about="These settings are saved on this phone or computer only." status={{ done: note }}>
        <div className="divide-y divide-line">
          <Choice
            id="clock"
            label="Clock"
            about={`Match times show like this: ${sample}. Times are always in your own time zone.`}
            value={settings.clock}
            options={[['auto', 'Like my device'], ['12', '12-hour (7:00 PM)'], ['24', '24-hour (19:00)']]}
            onChange={(clock) => change({ clock })}
          />
          <Choice
            id="text"
            label="Text size"
            about="Makes everything on the site smaller or bigger."
            value={settings.text}
            options={[['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['larger', 'Largest']]}
            onChange={(text) => change({ text })}
          />
        </div>
      </SettingsBox>

      <SettingsBox title="Motion and data">
        <div className="divide-y divide-line">
          <Switch
            id="reduce-motion"
            label="Reduce motion"
            about="Stops animations and moving effects. Your device's own setting is always followed too."
            checked={settings.motion === 'reduce'}
            onChange={(on) => change({ motion: on ? 'reduce' : 'auto' })}
          />
          <Switch
            id="data-saver"
            label="Data saver"
            about="Doesn't load the big background pictures, so pages use less mobile data."
            checked={settings.dataSaver}
            onChange={(dataSaver) => change({ dataSaver })}
          />
        </div>
        <button type="button" onClick={() => { resetDisplaySettings(); setNote('Back to the normal settings'); }} className="btn btn-ghost btn-sm mt-3">
          Reset display settings
        </button>
      </SettingsBox>
    </>
  );
}
