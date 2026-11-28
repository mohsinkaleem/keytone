import { useCallback, useEffect, useState } from 'react'
import { audio } from '../audio/engine'
import { loadSettings, saveSettings, type Settings } from '../lib/storage'

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadSettings)

  useEffect(() => {
    saveSettings(settings)
    audio.setVolume(settings.volume)
    audio.setReverb(settings.reverb)
    audio.setInstrument(settings.instrument)
    audio.setPad(settings.pad)
    audio.errorSoundOn = settings.errorSound
  }, [settings])

  useEffect(() => {
    audio.setMood(settings.mood)
  }, [settings.mood])

  const update = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }))
  }, [])

  return { settings, update }
}
