Imports System

Module Inventory
    Private ReadOnly Names As String() = {"apple", "pear"}

    Function Describe(count As Integer) As String
        If count > 10 Then
            Return "plenty"
        ElseIf count > 0 Then
            Return "few"
        Else
            Return "none"
        End If
    End Function

    ' Print the status of each item.
    Sub Main()
        For Each name As String In Names
            Console.WriteLine(name)
        Next
        Dim index As Integer = 0
        While index < 2
            Console.WriteLine(Describe(index))
            index += 1
        End While
        Try
            Throw New Exception("failed")
        Catch ex As Exception
            Console.WriteLine(ex.Message)
        Finally
            Console.WriteLine("done")
        End Try
    End Sub
End Module
