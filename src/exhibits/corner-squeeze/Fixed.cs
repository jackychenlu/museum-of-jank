public static class GridStep
{
    /// May the path go from (x, y) to its neighbour (x + dx, y + dy)?
    /// walls is indexed [y, x]. Off the map counts as wall.
    public static bool CanStep(bool[,] walls, int x, int y, int dx, int dy)
    {
        if (!Open(walls, x + dx, y + dy)) return false;
        if (dx == 0 || dy == 0) return true;
        return Open(walls, x + dx, y) && Open(walls, x, y + dy); // a body needs both sides free
    }

    private static bool Open(bool[,] walls, int x, int y)
    {
        return y >= 0 && y < walls.GetLength(0) && x >= 0 && x < walls.GetLength(1) && !walls[y, x];
    }
}
