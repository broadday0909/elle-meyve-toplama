using UnityEngine;
using UnityEngine.EventSystems;

namespace OneMillionFruit
{
    public class VirtualJoystick : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        public PlayerController player;
        public RectTransform handle;
        public float radius = 48f;
        private RectTransform rect;

        private void Awake() { rect = GetComponent<RectTransform>(); }

        public void OnPointerDown(PointerEventData e) => OnDrag(e);

        public void OnDrag(PointerEventData e)
        {
            if (rect == null || player == null) return;
            if (RectTransformUtility.ScreenPointToLocalPointInRectangle(rect, e.position, e.pressEventCamera, out var local))
            {
                Vector2 clamped = Vector2.ClampMagnitude(local, radius);
                if (handle != null) handle.anchoredPosition = clamped;
                player.virtualMoveInput = clamped / radius;
            }
        }

        public void OnPointerUp(PointerEventData e)
        {
            if (handle != null) handle.anchoredPosition = Vector2.zero;
            if (player != null) player.virtualMoveInput = Vector2.zero;
        }
    }

    public class TouchLookPad : MonoBehaviour, IDragHandler
    {
        public GameManager gm;
        public void OnDrag(PointerEventData e)
        {
            if (gm == null || gm.player == null || gm.phase != GamePhase.Playing) return;
            gm.player.AddLookDelta(e.delta.x * 0.25f, e.delta.y * 0.25f, gm.lookSensitivity);
        }
    }
}
