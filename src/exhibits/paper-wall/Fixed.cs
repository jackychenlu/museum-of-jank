using System;

public static class Sweep
{
    /// Checks the whole path of this step, not only where it ends.
    /// Returns how far along the path the hit is (0 to 1), or -1 for a miss.
    /// For a round bullet, grow the box by its radius first.
    /// Unity: for physics bodies, Physics2D.Raycast or continuous collision does this for you.
    public static float Hit(float x0, float y0, float x1, float y1,
                            float left, float top, float right, float bottom)
    {
        float enter = 0f, exit = 1f;
        if (!Axis(x0, x1 - x0, left, right, ref enter, ref exit)) return -1f;
        if (!Axis(y0, y1 - y0, top, bottom, ref enter, ref exit)) return -1f;
        return enter <= exit ? enter : -1f;
    }

    private static bool Axis(float start, float move, float min, float max, ref float enter, ref float exit)
    {
        if (move == 0f) return start >= min && start <= max; // parallel: inside or never
        float a = (min - start) / move;
        float b = (max - start) / move;
        enter = MathF.Max(enter, MathF.Min(a, b));
        exit = MathF.Min(exit, MathF.Max(a, b));
        return true;
    }
}
