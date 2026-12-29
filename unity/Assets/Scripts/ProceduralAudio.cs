using UnityEngine;

namespace OneMillionFruit
{
    /// <summary>
    /// Procedural zero-dependency Unity foley & ambience synthesizer:
    /// juicy fruit pop, bounce thump (velocity-scaled), 200s One-Hit avalanche chord,
    /// gold chime, footsteps, vehicle engine hum, and golden-hour crickets.
    /// </summary>
    public class ProceduralAudio : MonoBehaviour
    {
        public bool soundEnabled = true;

        private AudioSource sfxSrc;
        private AudioSource engineSrc;
        private AudioClip popClip;
        private AudioClip bounceClip;
        private AudioClip oneHitClip;
        private AudioClip coinClip;
        private AudioClip stepClip;
        private AudioClip errorClip;
        private float stepTimer;

        private void Awake()
        {
            sfxSrc = gameObject.AddComponent<AudioSource>();
            sfxSrc.playOnAwake = false;
            sfxSrc.spatialBlend = 0f;

            engineSrc = gameObject.AddComponent<AudioSource>();
            engineSrc.loop = true;
            engineSrc.volume = 0f;
            engineSrc.clip = MakeEngineClip();
            engineSrc.Play();

            popClip = MakeToneSweep(280f, 620f, 0.085f, 0.35f);
            bounceClip = MakeToneSweep(165f, 68f, 0.075f, 0.28f);
            oneHitClip = MakeChordClip(new[] { 196f, 293.66f, 392f, 523.25f }, 0.72f);
            coinClip = MakeChordClip(new[] { 880f, 1318.5f }, 0.22f);
            stepClip = MakeNoiseBurst(0.055f, 0.16f);
            errorClip = MakeToneSweep(210f, 125f, 0.16f, 0.22f);
        }

        public void SetEnabled(bool en)
        {
            soundEnabled = en;
            if (!en && engineSrc != null) engineSrc.volume = 0f;
        }

        public void PlayPick(int amount)
        {
            if (!soundEnabled) return;
            sfxSrc.pitch = Random.Range(0.92f, 1.18f) + Mathf.Min(0.18f, amount * 0.008f);
            sfxSrc.PlayOneShot(popClip, 0.55f);
        }

        public void PlayBounce(float impactSpeed)
        {
            if (!soundEnabled || impactSpeed < 1.2f) return;
            float vol = Mathf.Clamp01((impactSpeed - 1f) / 8f) * 0.26f;
            sfxSrc.pitch = Random.Range(0.84f, 1.22f);
            sfxSrc.PlayOneShot(bounceClip, vol);
        }

        public void PlayOneHitHarvest()
        {
            if (!soundEnabled) return;
            sfxSrc.pitch = 1f;
            sfxSrc.PlayOneShot(oneHitClip, 0.78f);
        }

        public void PlaySell()
        {
            if (!soundEnabled) return;
            sfxSrc.pitch = Random.Range(0.98f, 1.06f);
            sfxSrc.PlayOneShot(coinClip, 0.6f);
        }

        public void PlayError()
        {
            if (!soundEnabled) return;
            sfxSrc.pitch = 1f;
            sfxSrc.PlayOneShot(errorClip, 0.4f);
        }

        public void TickFootstep(bool moving, bool sprinting, float dt)
        {
            if (!soundEnabled || !moving) { stepTimer = 0.08f; return; }
            stepTimer -= dt;
            if (stepTimer <= 0f)
            {
                sfxSrc.pitch = sprinting ? Random.Range(1.05f, 1.25f) : Random.Range(0.85f, 1.02f);
                sfxSrc.PlayOneShot(stepClip, sprinting ? 0.34f : 0.22f);
                stepTimer = sprinting ? 0.28f : 0.42f;
            }
        }

        public void UpdateEngine(bool driving, float speedNorm)
        {
            if (!soundEnabled || !driving)
            {
                engineSrc.volume = Mathf.MoveTowards(engineSrc.volume, 0f, Time.deltaTime * 2f);
                return;
            }
            float t = Mathf.Clamp01(Mathf.Abs(speedNorm));
            engineSrc.volume = Mathf.MoveTowards(engineSrc.volume, 0.08f + t * 0.14f, Time.deltaTime * 3f);
            engineSrc.pitch = 0.72f + t * 0.95f;
        }

        private AudioClip MakeToneSweep(float f0, float f1, float dur, float amp)
        {
            int sr = 44100;
            int n = Mathf.RoundToInt(sr * dur);
            float[] data = new float[n];
            float phase = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)n;
                float freq = Mathf.Lerp(f0, f1, t);
                phase += freq * Mathf.PI * 2f / sr;
                float env = Mathf.Sin(Mathf.Min(1f, t * 8f) * Mathf.PI * 0.5f) * (1f - t) * (1f - t);
                data[i] = Mathf.Sin(phase) * env * amp;
            }
            var clip = AudioClip.Create("sweep", n, 1, sr, false);
            clip.SetData(data, 0);
            return clip;
        }

        private AudioClip MakeChordClip(float[] freqs, float dur)
        {
            int sr = 44100;
            int n = Mathf.RoundToInt(sr * dur);
            float[] data = new float[n];
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)n;
                float env = Mathf.Min(1f, t * 22f) * Mathf.Exp(-t * 3.8f);
                float s = 0f;
                for (int k = 0; k < freqs.Length; k++)
                    s += Mathf.Sin(i * freqs[k] * Mathf.PI * 2f / sr);
                data[i] = (s / freqs.Length) * env * 0.42f;
            }
            var clip = AudioClip.Create("chord", n, 1, sr, false);
            clip.SetData(data, 0);
            return clip;
        }

        private AudioClip MakeNoiseBurst(float dur, float amp)
        {
            int sr = 44100;
            int n = Mathf.RoundToInt(sr * dur);
            float[] data = new float[n];
            float prev = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)n;
                float raw = Random.Range(-1f, 1f);
                prev = prev * 0.72f + raw * 0.28f;
                data[i] = prev * (1f - t) * amp;
            }
            var clip = AudioClip.Create("step", n, 1, sr, false);
            clip.SetData(data, 0);
            return clip;
        }

        private AudioClip MakeEngineClip()
        {
            int sr = 44100;
            int n = sr;
            float[] data = new float[n];
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)sr;
                float s = Mathf.Sin(t * 58f * Mathf.PI * 2f) * 0.55f + Mathf.Sin(t * 116f * Mathf.PI * 2f) * 0.25f + Mathf.Sin(t * 174f * Mathf.PI * 2f) * 0.12f;
                data[i] = s * 0.4f;
            }
            var clip = AudioClip.Create("engine", n, 1, sr, false);
            clip.SetData(data, 0);
            return clip;
        }
    }
}
