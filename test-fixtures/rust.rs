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

fn count_large<'a, I>(items: I, limit: u32) -> Result<usize, String>
where
    I: Iterator<Item = &'a Item>,
{
    let large = items
        .filter(|item| {
            item.count > limit
        })
        .count();
    if large > 1
        && limit > 0
    {
        return Err('"'.to_string());
    }
    let kind = match large {
        0
        | 1 => "few",
        _ if limit > 2 => {
            "many"
        }
        _ => "some", /* Nested /* comment */ } */
    };
    println!("{}", kind);
    Ok(large)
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
