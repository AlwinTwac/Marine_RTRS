Public Class Vessel
    Public Property VesselId As Integer
    Public Property ImoNumber As String
    Public Property VesselName As String
    Public Property CallSign As String
    Public Property Mmsi As String
    Public Property VesselType As String
    Public Property FlagState As String
    Public Property GrossTonnage As Decimal?
    Public Property Length As Decimal?
    Public Property Beam As Decimal?
    Public Property Draft As Decimal?
    Public Property OwnerCompany As String
    Public Property CaptainName As String
    Public Property EmergencyContact As String
    Public Property IsActive As Boolean
    Public Property CreatedAt As DateTime
    Public Property UpdatedAt As DateTime
    Public Property CurrentPosition As Position
    Public Property LastUpdate As DateTime?

    Public Sub New()
        IsActive = True
        CreatedAt = DateTime.Now
        UpdatedAt = DateTime.Now
    End Sub

    Public Overrides Function ToString() As String
        Return $"{VesselName} ({CallSign})"
    End Function
End Class
