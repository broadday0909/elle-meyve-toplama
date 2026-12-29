using UnityEngine;

namespace OneMillionFruit
{
    /// <summary>
    /// Smooth first-person ONLY controller (WASD + Mouse Look + Mobile Virtual Joystick & Drag Look):
    /// breathing camera sway, stride head bob, dynamic tree-canopy shade tinting on held hand/gear,
    /// stamina sprint, and real scanned held wicker basket / oak iron-hooped bucket rig!
    /// </summary>
    public class PlayerController : MonoBehaviour
    {
        public Camera playerCamera;
        public Transform fpHandRoot;
        public Transform fpGearHolder;
        public Renderer[] fpShadeRenderers;
        public GameObject readyWristGlow;

        public GameObject basketGearGO;
        public GameObject bucketGearGO;
        public GameObject sackGearGO;
        public GameObject barrowGearGO;

        [HideInInspector] public Vector3 velocity;
        [HideInInspector] public float yaw;
        [HideInInspector] public float pitch;
        [HideInInspector] public float stamina = 100f;
        [HideInInspector] public float pickAnim;
        [HideInInspector] public Vector2 virtualMoveInput;
        [HideInInspector] public bool virtualSprintHeld;

        private float targetYaw;
        private float targetPitch;
        private float gaitPhase;
        private float currentShade = 1f;
        private Color[] baseColors;

        private void Start()
        {
            yaw = targetYaw = 180f;
            if (fpShadeRenderers != null)
            {
                baseColors = new Color[fpShadeRenderers.Length];
                for (int i = 0; i < fpShadeRenderers.Length; i++)
                    baseColors[i] = fpShadeRenderers[i] != null && fpShadeRenderers[i].material.HasProperty("_BaseColor")
                        ? fpShadeRenderers[i].material.GetColor("_BaseColor") : Color.white;
            }
        }

        public void SetRigVisible(bool vis)
        {
            if (fpHandRoot != null) fpHandRoot.gameObject.SetActive(vis);
            if (fpGearHolder != null) fpGearHolder.gameObject.SetActive(vis);
        }

        public void EquipGearVisual(string gearId)
        {
            string show = gearId == "tasima_arabasi" ? "el_arabasi" : gearId;
            if (basketGearGO != null) basketGearGO.SetActive(show == "sepet" || string.IsNullOrEmpty(show));
            if (bucketGearGO != null) bucketGearGO.SetActive(show == "kova");
            if (sackGearGO != null) sackGearGO.SetActive(show == "cuval");
            if (barrowGearGO != null) barrowGearGO.SetActive(show == "el_arabasi");
        }

        public void AddLookDelta(float dx, float dy, float sensitivity)
        {
            targetYaw += dx * sensitivity;
            targetPitch = Mathf.Clamp(targetPitch - dy * sensitivity, -68f, 62f);
        }

        public void TickMovement(float dt, SaveData save, OrchardStreamer streamer, ProceduralAudio audio, float oneHitCd, System.Func<Vector3, Vector3> resolveCols)
        {
            float inFwd = virtualMoveInput.y;
            float inStrafe = virtualMoveInput.x;
            if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)) inFwd += 1f;
            if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) inFwd -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) inStrafe += 1f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) inStrafe -= 1f;

            bool moving = Mathf.Sqrt(inFwd * inFwd + inStrafe * inStrafe) > 0.08f;
            bool sprintWanted = virtualSprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            bool sprinting = sprintWanted && moving && stamina > 2f;

            stamina = sprinting ? Mathf.Max(0f, stamina - dt * 22f) : Mathf.Min(100f, stamina + dt * 17f);

            float camDamp = 1f - Mathf.Exp(-16f * dt);
            yaw = Mathf.LerpAngle(yaw, targetYaw, camDamp);
            pitch = Mathf.Lerp(pitch, targetPitch, camDamp);

            float yawRad = yaw * Mathf.Deg2Rad;
            Vector3 fwd = new Vector3(Mathf.Sin(yawRad), 0f, Mathf.Cos(yawRad));
            Vector3 right = new Vector3(Mathf.Cos(yawRad), 0f, -Mathf.Sin(yawRad));
            Vector3 wish = fwd * inFwd + right * inStrafe;
            if (wish.magnitude > 1f) wish.Normalize();

            float cap = GameBalance.GetMoveSpeed(save) * (sprinting ? 1.72f : 1f);
            float accel = 1f - Mathf.Exp(-(moving ? 9.5f : 11.5f) * dt);
            velocity.x = Mathf.Lerp(velocity.x, wish.x * cap, accel);
            velocity.z = Mathf.Lerp(velocity.z, wish.z * cap, accel);

            Vector3 p = transform.position;
            p.x += velocity.x * dt;
            p.z += velocity.z * dt;
            if (resolveCols != null) p = resolveCols(p);
            float horizSpd = new Vector2(velocity.x, velocity.z).magnitude;
            float targetY = WorldConfig.GetTerrainHeight(p.x, p.z);
            p.y = Mathf.Lerp(p.y, targetY, 1f - Mathf.Exp(-18f * dt));
            transform.position = p;

            // Footsteps & gait sway
            audio?.TickFootstep(horizSpd > 0.6f, sprinting, dt);
            float spdNorm = Mathf.Clamp(horizSpd / 7.8f, 0f, 1.5f);
            gaitPhase += dt * (sprinting ? 11.5f : 7.8f) * Mathf.Clamp01(spdNorm);
            pickAnim = Mathf.Max(0f, pickAnim - dt * 3f);

            float breath = Mathf.Sin(Time.time * 1.9f) * 0.014f * (1f - Mathf.Clamp01(spdNorm));
            float bob = Mathf.Abs(Mathf.Sin(gaitPhase)) * 0.055f * Mathf.Clamp01(spdNorm) + breath;
            float swayRoll = Mathf.Sin(gaitPhase) * 0.55f * Mathf.Clamp01(spdNorm);

            if (playerCamera != null)
            {
                float targetFov = sprinting ? 65f : 59f;
                playerCamera.fieldOfView = Mathf.Lerp(playerCamera.fieldOfView, targetFov, 1f - Mathf.Exp(-7f * dt));
                playerCamera.transform.position = new Vector3(p.x, p.y + 1.66f + bob, p.z);
                playerCamera.transform.rotation = Quaternion.Euler(pitch, yaw, swayRoll);
            }

            float amp = Mathf.Clamp01(spdNorm) * (sprinting ? 0.042f : 0.022f);
            if (fpHandRoot != null)
            {
                fpHandRoot.localPosition = new Vector3(
                    0.34f + Mathf.Cos(gaitPhase) * amp * 0.8f,
                    -0.28f + Mathf.Abs(Mathf.Sin(gaitPhase)) * amp + pickAnim * 0.14f,
                    0.50f + pickAnim * 0.24f
                );
                fpHandRoot.localRotation = Quaternion.Euler(-pickAnim * 32f, 0f, 0f);
            }
            if (fpGearHolder != null)
            {
                fpGearHolder.localPosition = new Vector3(
                    -0.26f - Mathf.Cos(gaitPhase) * amp * 0.6f,
                    -0.36f + Mathf.Abs(Mathf.Sin(gaitPhase)) * amp * 0.85f,
                    0.62f
                );
            }
            if (readyWristGlow != null)
                readyWristGlow.SetActive(save.skillOneHit >= 1 && oneHitCd <= 0f);

            // Dynamic canopy shade tinting on held hand & basket
            if (streamer != null && fpShadeRenderers != null && baseColors != null)
            {
                float targetShade = streamer.IsUnderCanopy(p) ? 0.68f : 1f;
                currentShade = Mathf.Lerp(currentShade, targetShade, 1f - Mathf.Exp(-6.5f * dt));
                for (int i = 0; i < fpShadeRenderers.Length; i++)
                {
                    if (fpShadeRenderers[i] != null && fpShadeRenderers[i].material.HasProperty("_BaseColor"))
                        fpShadeRenderers[i].material.SetColor("_BaseColor", baseColors[i] * currentShade);
                }
            }
        }
    }
}
