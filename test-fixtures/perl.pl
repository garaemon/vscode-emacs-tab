use strict;
use warnings;

my %ages = (
    alice => 30,
    bob   => 25,
);

# Return the names of the people who are old enough.
sub find_adults {
    my ($people, $limit) = @_;
    my @names;
    my $usage = <<"LITERAL";
        literal {
  literal it's
LITERAL
    foreach my $name (sort keys %$people) {
        if ($people->{$name} >= $limit) {
            push @names, $name;
        } elsif ($people->{$name} < 0) {
            die "invalid age";
        } else {
            next;
        }
    }
    return @names;
}

my $options = {
    limit => 26,
    tags  => [
        'a',
        'b',
    ],
};
print join(", ", find_adults(\%ages, $options->{limit})), "\n";
