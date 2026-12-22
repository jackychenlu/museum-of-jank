using System;

public static class LineOfSight
{
    /// Can (ax, ay) and (bx, by) see each other? The answer is the same both ways.
    /// walls is indexed [y, x].
    public static bool CanSee(bool[,] walls, int ax, int ay, int bx, int by)
    {
        // Always walk the line from the same end, whoever is asking.
        if (ay > by || (ay == by && ax > bx)) (ax, ay, bx, by) = (bx, by, ax, ay);

        int dx = Math.Abs(bx - ax), dy = -Math.Abs(by - ay);
        int sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
        int error = dx + dy, x = ax, y = ay;
        while (x != bx || y != by)
        {
            if ((x != ax || y != ay) && walls[y, x]) return false;
            int e2 = 2 * error;
            if (e2 >= dy) { error += dy; x += sx; }
            if (e2 <= dx) { error += dx; y += sy; }
        }
        return true;
    }
}
