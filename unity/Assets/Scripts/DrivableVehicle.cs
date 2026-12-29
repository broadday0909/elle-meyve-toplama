using UnityEngine;

namespace OneMillionFruit
{
    /// <summary>
    /// Drivable Toplama Arabası tailored for the 136 km valley estate:
    /// 48 m/s cruise / 95 m/s turbo, 4 spinning wheels, steering front axle, cockpit wheel,
    /// real terrain slope pitch/roll alignment, dynamic suspension turn roll, rear dust particles,
    /// drive-by automatic orchard harvesting, and stacked real fruit cargo visuals!
    /// </summary>
    public class DrivableVehicle : MonoBehaviour
    {
        public Transform[] wheelSpinMeshes;
        public Transform[] frontSteerPivots;
        public Transform steeringWheel;
        public Transform cockpitEye;
        public Transform cargoMount;
        public ParticleSystem rearDust;

        [HideInInspector] public float speed;
        [HideInInspector] public float steer;
        [HideInInspector] public float yawDeg;
        private float pitchDeg;
        private float rollDeg;
        private float driveHarvestTick;

        public void SyncCargoVisuals(SaveData save, FruitPhysicsPool pool)
        {
            if (cargoMount == null) return;
            for (int i = cargoMount.childCount - 1; i >= 0; i--)
                Destroy(cargoMount.GetChild(i).gameObject);

            int total = save.GetLoadCount();
            if (total <= 0) return;
            int count = Mathf.Min(42, Mathf.CeilToInt(total / 8f));
            for (int i = 0; i < count; i++)
            {
                FruitKind k = save.loadApple > 0 && i % 3 == 0 ? FruitKind.Apple : save.loadPear > 0 && i % 3 == 1 ? FruitKind.Pear : FruitKind.Orange;
                var go = new GameObject("CargoFruit");
                go.transform.SetParent(cargoMount, false);
                int layer = i / 14;
                int cx = (i % 4) - 2;
                int rz = (i % 14) / 4 - 2;
                go.transform.localPosition = new Vector3(cx * 0.34f + (layer % 2) * 0.08f, 0.14f + layer * 0.19f, rz * 0.34f);
                float ns = pool != null ? pool.GetMeshScale(k) : 1f;
                go.transform.localScale = Vector3.one * (ns * 0.95f);
                var mf = go.AddComponent<MeshFilter>();
                var mr = go.AddComponent<MeshRenderer>();
                if (pool != null)
                {
                    mf.sharedMesh = k == FruitKind.Apple ? pool.appleMesh : k == FruitKind.Pear ? pool.pearMesh : pool.orangeMesh;
                    mr.sharedMaterial = k == FruitKind.Apple ? pool.appleMat : k == FruitKind.Pear ? pool.pearMat : pool.orangeMat;
                }
            }
        }

        public void TickDriving(float dt, Vector2 input, bool turbo, Camera cam, float camPitch, SaveData save, ProceduralAudio audio,
            System.Action<float> onDriveByHarvest, System.Func<Vector3, Vector3> resolveCols)
        {
            float inFwd = input.y;
            float inStrafe = input.x;
            if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)) inFwd += 1f;
            if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) inFwd -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) inStrafe += 1f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) inStrafe -= 1f;

            bool boost = turbo || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            float maxSpd = boost ? 95f : 48f;
            float accel = inFwd > 0f ? 44f : inFwd < 0f ? 30f : 0f;
            if (Mathf.Abs(inFwd) > 0.05f) speed += inFwd * accel * dt;
            else speed *= Mathf.Exp(-2.8f * dt);
            speed = Mathf.Clamp(speed, -20f, maxSpd);

            float targetSteer = Mathf.Clamp(inStrafe, -1f, 1f) * 32f;
            steer = Mathf.Lerp(steer, targetSteer, 1f - Mathf.Exp(-9f * dt));
            float turnFactor = Mathf.Clamp01(Mathf.Abs(speed) / 4.2f) * (speed >= 0f ? 1f : -1f);
            yawDeg += steer * turnFactor * 2.2f * dt;

            float rad = yawDeg * Mathf.Deg2Rad;
            Vector3 p = transform.position;
            p.x += Mathf.Sin(rad) * speed * dt;
            p.z += Mathf.Cos(rad) * speed * dt;
            if (resolveCols != null) p = resolveCols(p);
            float gY = WorldConfig.GetTerrainHeight(p.x, p.z);
            p.y = Mathf.Lerp(p.y, gY, 1f - Mathf.Exp(-16f * dt));
            transform.position = p;

            // Terrain slope pitch & roll + suspension cornering lean
            float sY = Mathf.Sin(rad), cY = Mathf.Cos(rad);
            float hF = WorldConfig.GetTerrainHeight(p.x + sY * 1.4f, p.z + cY * 1.4f);
            float hB = WorldConfig.GetTerrainHeight(p.x - sY * 1.4f, p.z - cY * 1.4f);
            float hL = WorldConfig.GetTerrainHeight(p.x - cY * 0.95f, p.z + sY * 0.95f);
            float hR = WorldConfig.GetTerrainHeight(p.x + cY * 0.95f, p.z - sY * 0.95f);
            float tPitch = -Mathf.Atan2(hF - hB, 2.8f) * Mathf.Rad2Deg;
            float tRoll = Mathf.Atan2(hL - hR, 1.9f) * Mathf.Rad2Deg;
            float suspPitch = -inFwd * 2.2f;
            float suspRoll = steer * (speed / 65f) * 0.14f;

            pitchDeg = Mathf.Lerp(pitchDeg, tPitch + suspPitch, 1f - Mathf.Exp(-10f * dt));
            rollDeg = Mathf.Lerp(rollDeg, tRoll + suspRoll, 1f - Mathf.Exp(-10f * dt));
            transform.rotation = Quaternion.Euler(pitchDeg, yawDeg, rollDeg);

            if (wheelSpinMeshes != null)
            {
                float dRot = (speed * dt / 0.42f) * Mathf.Rad2Deg;
                for (int i = 0; i < wheelSpinMeshes.Length; i++)
                    if (wheelSpinMeshes[i] != null) wheelSpinMeshes[i].Rotate(dRot, 0f, 0f, Space.Self);
            }
            if (frontSteerPivots != null)
            {
                for (int i = 0; i < frontSteerPivots.Length; i++)
                    if (frontSteerPivots[i] != null) frontSteerPivots[i].localRotation = Quaternion.Euler(0f, steer, 0f);
            }
            if (steeringWheel != null) steeringWheel.localRotation = Quaternion.Euler(0f, 0f, -steer * 2.2f);

            if (rearDust != null)
            {
                var em = rearDust.emission;
                em.enabled = Mathf.Abs(speed) > 4f;
            }

            audio?.UpdateEngine(true, speed / 64f);

            driveHarvestTick -= dt;
            if (driveHarvestTick <= 0f && Mathf.Abs(speed) > 1.5f && save.GetLoadCount() < GameBalance.GetGearCapacity(save))
            {
                onDriveByHarvest?.Invoke(7.5f);
                driveHarvestTick = 0.42f;
            }

            if (cam != null)
            {
                float targetFov = boost ? 74f : 62f;
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, targetFov, 1f - Mathf.Exp(-6f * dt));
                cam.transform.position = cockpitEye != null ? cockpitEye.position : p + Vector3.up * 1.65f;
                cam.transform.rotation = Quaternion.Euler(camPitch, yawDeg, -rollDeg * 0.4f);
            }
        }
    }
}
