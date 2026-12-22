using System;

/// Fires at the rate you asked for, at any frame rate.
public class Trigger
{
    private readonly float interval;
    private float cooldown;

    public Trigger(float interval) { this.interval = interval; }

    /// Call once per frame. Returns how many shots to fire, which can be more than one.
    public int Update(bool held, float dt)
    {
        if (cooldown > 0f) cooldown -= dt;
        if (!held)
        {
            cooldown = MathF.Max(0f, cooldown); // no saving up shots while idle
            return 0;
        }
        int shots = 0;
        while (cooldown <= 0f)
        {
            shots++;
            cooldown += interval; // keeps the leftover, so lateness never adds up
        }
        return shots;
    }
}
