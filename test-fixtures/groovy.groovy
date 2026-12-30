class Greeter {
    String name

    String greet() {
        def usage = """
        literal {
  literal it's
 literal"""
        def query = '''
        literal {
  literal it's
 literal'''
        if (name) {
            return "Hello, ${name}"
        } else {
            return 'Hello'
        }
    }
}

def settings = [
    debug: true,
    level: 3,
]

String describe(int level, String name,
    boolean debug) {
    switch (level) {
        case 1:
            return "low ${debug ? "}" : name}"
        case 2:
            break
        default:
            return name =~ /["'{]/ ? 'quoted' : 'plain'
    }
    if (debug &&
        level > 1) {
        return 'debug'
    }
    return [1, 2]
        .collect { it * 2 }
        .join(',')
}

// Repeat the greeting for each level.
for (int i = 0; i < settings.level; i++) {
    println new Greeter(name: 'World').greet()
}

try {
    new File('missing.txt').text
} catch (FileNotFoundException error) {
    println error.message
} finally {
    println 'done'
}

// Control statements without braces.
int sumUntil(int limit) {
    int total = 0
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

[1, 2].each { value ->
    println value
}
settings.each({ key, value ->
    println key
})
[3].each { it ->
}
