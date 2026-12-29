use std::collections::HashMap;

#[derive(Debug, Clone)]
struct Item {
    name: String,
    count: u32,
}

enum Command {
    Add(Item),
    Clear,
}

impl Item {
    fn is_empty(&self) -> bool {
        self.count == 0
    }
}

/// Apply the command to the inventory.
fn apply(items: &mut HashMap<String, Item>, command: Command) {
    match command {
        Command::Add(item) => {
            if item.is_empty() {
                return;
            }
            items.insert(item.name.clone(), item);
        }
        Command::Clear => items.clear(),
    }
}

fn main() {
    let usage = "
        literal {
  literal it's
 literal";
    let query = r#"
        literal {
  literal it's
 literal " "#;
    println!("{}{}", usage, query);
    let mut items = HashMap::new();
    let names = vec![
        "apple",
        "pear",
    ];
    for name in names {
        apply(
            &mut items,
            Command::Add(Item {
                name: name.to_string(),
                count: 1,
            }),
        );
    }
    while !items.is_empty() {
        apply(&mut items, Command::Clear);
    }
    let twice = |value: u32| {
        value * 2
    };
    println!("{}", twice(1));
}
