using System;

/// Freezes the game for a moment on a hit. Overlapping hits are safe.
public class HitStop
{
    private float left;

    /// The longest freeze wins. They do not add up.
    public void Hit(float seconds) { left = MathF.Max(left, seconds); }

    /// Call once per frame with REAL time. Multiply game time by the result.
    /// Unity: Time.timeScale = hitStop.Update(Time.unscaledDeltaTime);
    public float Update(float realDt)
    {
        if (left <= 0f) return 1f;
        left -= realDt;
        return 0f;
    }
}
