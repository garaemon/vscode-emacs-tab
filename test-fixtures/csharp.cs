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
