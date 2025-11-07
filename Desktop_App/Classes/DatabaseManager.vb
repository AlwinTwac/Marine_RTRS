Imports MySql.Data.MySqlClient
Imports System.Configuration
Imports System.Threading.Tasks

Public Class DatabaseManager
    Private Shared _connectionString As String
    Private Shared _instance As DatabaseManager

    Public Shared ReadOnly Property Instance As DatabaseManager
        Get
            If _instance Is Nothing Then
                _instance = New DatabaseManager()
            End If
            Return _instance
        End Get
    End Property

    Private Sub New()
        _connectionString = ConfigurationManager.ConnectionStrings("MERSConnection").ConnectionString
    End Sub

    Public Function GetConnection() As MySqlConnection
        Return New MySqlConnection(_connectionString)
    End Function

    Public Async Function TestConnectionAsync() As Task(Of Boolean)
        Try
            Using connection = GetConnection()
                Await connection.OpenAsync()
                Return connection.State = ConnectionState.Open
            End Using
        Catch ex As Exception
            System.Diagnostics.Debug.WriteLine($"Database connection test failed: {ex.Message}")
            Return False
        End Try
    End Function

    Public Async Function ExecuteNonQueryAsync(sql As String, parameters As Dictionary(Of String, Object)) As Task(Of Integer)
        Using connection = GetConnection()
            Await connection.OpenAsync()
            Using command As New MySqlCommand(sql, connection)
                If parameters IsNot Nothing Then
                    For Each param In parameters
                        command.Parameters.AddWithValue(param.Key, param.Value)
                    Next
                End If
                Return Await command.ExecuteNonQueryAsync()
            End Using
        End Using
    End Function

    Public Async Function ExecuteScalarAsync(Of T)(sql As String, parameters As Dictionary(Of String, Object)) As Task(Of T)
        Using connection = GetConnection()
            Await connection.OpenAsync()
            Using command As New MySqlCommand(sql, connection)
                If parameters IsNot Nothing Then
                    For Each param In parameters
                        command.Parameters.AddWithValue(param.Key, param.Value)
                    Next
                End If
                Dim result = Await command.ExecuteScalarAsync()
                If result Is Nothing OrElse result Is DBNull.Value Then
                    Return Nothing
                End If
                Return CType(result, T)
            End Using
        End Using
    End Function

    Public Async Function ExecuteReaderAsync(sql As String, parameters As Dictionary(Of String, Object)) As Task(Of List(Of Dictionary(Of String, Object)))
        Dim results As New List(Of Dictionary(Of String, Object))

        Using connection = GetConnection()
            Await connection.OpenAsync()
            Using command As New MySqlCommand(sql, connection)
                If parameters IsNot Nothing Then
                    For Each param In parameters
                        command.Parameters.AddWithValue(param.Key, param.Value)
                    Next
                End If

                Using reader = Await command.ExecuteReaderAsync()
                    While Await reader.ReadAsync()
                        Dim row As New Dictionary(Of String, Object)
                        For i As Integer = 0 To reader.FieldCount - 1
                            row(reader.GetName(i)) = If(reader.IsDBNull(i), Nothing, reader.GetValue(i))
                        Next
                        results.Add(row)
                    End While
                End Using
            End Using
        End Using

        Return results
    End Function

    Public Function SafeGetValue(Of T)(row As Dictionary(Of String, Object), columnName As String, Optional defaultValue As T = Nothing) As T
        If row.ContainsKey(columnName) AndAlso row(columnName) IsNot Nothing AndAlso row(columnName) IsNot DBNull.Value Then
            Try
                If GetType(T) = GetType(DateTime) AndAlso TypeOf row(columnName) Is DateTime Then
                    Return CType(row(columnName), T)
                ElseIf GetType(T) = GetType(DateTime?) AndAlso TypeOf row(columnName) Is DateTime Then
                    Return CType(CType(row(columnName), DateTime?), T)
                ElseIf GetType(T) = GetType(Integer) AndAlso IsNumeric(row(columnName)) Then
                    Return CType(Convert.ToInt32(row(columnName)), T)
                ElseIf GetType(T) = GetType(Integer?) AndAlso IsNumeric(row(columnName)) Then
                    Return CType(CType(Convert.ToInt32(row(columnName)), Integer?), T)
                ElseIf GetType(T) = GetType(Decimal) AndAlso IsNumeric(row(columnName)) Then
                    Return CType(Convert.ToDecimal(row(columnName)), T)
                ElseIf GetType(T) = GetType(Decimal?) AndAlso IsNumeric(row(columnName)) Then
                    Return CType(CType(Convert.ToDecimal(row(columnName)), Decimal?), T)
                ElseIf GetType(T) = GetType(Boolean) Then
                    If TypeOf row(columnName) Is Boolean Then
                        Return CType(row(columnName), T)
                    ElseIf IsNumeric(row(columnName)) Then
                        Return CType(Convert.ToBoolean(Convert.ToInt32(row(columnName))), T)
                    End If
                Else
                    Return CType(row(columnName), T)
                End If
            Catch ex As Exception
                System.Diagnostics.Debug.WriteLine($"Error converting value for column {columnName}: {ex.Message}")
                Return defaultValue
            End Try
        End If
        Return defaultValue
    End Function

    Public Async Function BeginTransactionAsync() As Task(Of MySqlTransaction)
        Dim connection = GetConnection()
        Await connection.OpenAsync()
        Return Await connection.BeginTransactionAsync()
    End Function

    Public Sub LogError(ex As Exception, context As String)
        Try
            Dim sql = "INSERT INTO audit_log (action, table_name, old_values, created_at) VALUES (@action, @table_name, @old_values, @created_at)"
            Dim parameters As New Dictionary(Of String, Object) From {
                {"@action", "ERROR"},
                {"@table_name", context},
                {"@old_values", $"{{""error"": ""{ex.Message}"", ""stack_trace"": ""{ex.StackTrace}""}}"},
                {"@created_at", DateTime.Now}
            }
            ExecuteNonQueryAsync(sql, parameters).Wait()
        Catch logEx As Exception
            System.Diagnostics.Debug.WriteLine($"Failed to log error: {logEx.Message}")
        End Try
    End Sub
End Class
