package main

import (
	"errors"
	"fmt"
	"time"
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

type Kind int

const (
	Small Kind = iota
	Large
)

func classify(balance, limit int,
	kind Kind) (string, error) {
	if balance > limit &&
		kind == Large {
		return "large", nil
	}
	switch kind {
	case Small,
		Large:
		return "known", nil
	default:
		// The kind is new.
		if balance == 0 {
			break
		}
	}
	message := "unknown" +
		" kind"
retry:
	for {
		select {
		case <-time.After(1):
			break retry
		}
	}
	return "", errors.New(message)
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
