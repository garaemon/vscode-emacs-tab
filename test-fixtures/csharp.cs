using System;
using System.Collections.Generic;

namespace Inventory
{
    public class Item
    {
        public string Name { get; set; }

        public int Count
        {
            get
            {
                return count;
            }
            set
            {
                count = Math.Max(0, value);
            }
        }

        private int count;
    }

    public static class Program
    {
        // Control statements without braces.
        static int SumUntil(int limit)
        {
            int total = 0;
            for (int i = 0; i < limit; i++)
                if (i > 2)
                    total += i;
                else if (i > 1)
                    total--;
                else
                    total++;
            while (total > 9)
                total--;
            if (total > 5)
            {
                total = 5;
            }
            return total;
        }

        static string Describe(Item item, string separator,
            int limit)
        {
            #region Names
            switch (item.Name)
            {
                case "apple":
                    return "fruit";
                case "leek":
                    {
                        return "vegetable";
                    }
                default:
                    break;
            }
            #endregion
#if DEBUG
            Console.WriteLine(@"C:\");
#endif
            var size = item.Count switch
            {
                0 => "empty",
                _ => $"{item.Count}{{ {(limit > 1 ? "many" : "one")}",
            };
            return string.Join(separator, new[] { size, "a" }
                .Where(name => name.Length > 1)
                .Select(name =>
                {
                    return name.Trim();
                }));
        }

        public static void Main(string[] args)
        {
            var items = new List<Item>
            {
                new Item { Name = "apple", Count = 1 },
                new Item { Name = "pear", Count = 2 },
            };

            var query = @"
        literal {
  literal it's
 literal """;
            var usage = """
        literal {
  literal it's
 literal""";
            // Print only the items in stock.
            foreach (var item in items)
            {
                if (item.Count > 0)
                {
                    Console.WriteLine(item.Name);
                }
                else
                {
                    Console.WriteLine("none");
                }
            }
        }
    }
}
