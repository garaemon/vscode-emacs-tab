package main

import (
	"errors"
	"fmt"
)

type Account struct {
	Name    string
	Balance int
}

var errInsufficient = errors.New("insufficient balance")

// Withdraw takes the amount from the account.
func (a *Account) Withdraw(amount int) error {
	if amount > a.Balance {
		return errInsufficient
	}
	a.Balance -= amount
	return nil
}

func describe(balance int) string {
	switch {
	case balance == 0:
		return "empty"
	}
	return "active"
}

func main() {
	fmt.Println(`
        literal {
  literal it's
 literal`)
	accounts := []*Account{
		{Name: "alice", Balance: 10},
		{Name: "bob", Balance: 5},
	}
	for _, account := range accounts {
		if err := account.Withdraw(7); err != nil {
			fmt.Println(err)
			continue
		} else {
			fmt.Println(describe(account.Balance))
		}
	}
	done := make(chan struct{})
	go func() {
		close(done)
	}()
	<-done
}
