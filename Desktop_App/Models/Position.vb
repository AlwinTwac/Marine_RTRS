Public Class Position
    Public Property PositionId As Long
    Public Property VesselId As Integer
    Public Property Latitude As Decimal
    Public Property Longitude As Decimal
    Public Property SpeedKnots As Decimal?
    Public Property CourseDegrees As Decimal?
    Public Property HeadingDegrees As Decimal?
    Public Property NavigationStatus As String
    Public Property Timestamp As DateTime
    Public Property DataSource As String
    Public Property CreatedAt As DateTime

    Public Sub New()
        Timestamp = DateTime.UtcNow
        CreatedAt = DateTime.Now
        DataSource = "gps"
        NavigationStatus = "under_way"
    End Sub

    Public Function GetDistanceFrom(otherPosition As Position) As Double
        ' Calculate distance using Haversine formula
        Const R As Double = 6371 ' Earth's radius in kilometers

        Dim lat1Rad = Math.PI * CDbl(Latitude) / 180
        Dim lat2Rad = Math.PI * CDbl(otherPosition.Latitude) / 180
        Dim deltaLatRad = Math.PI * CDbl(otherPosition.Latitude - Latitude) / 180
        Dim deltaLonRad = Math.PI * CDbl(otherPosition.Longitude - Longitude) / 180

        Dim a = Math.Sin(deltaLatRad / 2) * Math.Sin(deltaLatRad / 2) +
                Math.Cos(lat1Rad) * Math.Cos(lat2Rad) *
                Math.Sin(deltaLonRad / 2) * Math.Sin(deltaLonRad / 2)
        Dim c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a))

        Return R * c
    End Function

    Public Function GetBearingTo(otherPosition As Position) As Double
        Dim lat1Rad = Math.PI * CDbl(Latitude) / 180
        Dim lat2Rad = Math.PI * CDbl(otherPosition.Latitude) / 180
        Dim deltaLonRad = Math.PI * CDbl(otherPosition.Longitude - Longitude) / 180

        Dim y = Math.Sin(deltaLonRad) * Math.Cos(lat2Rad)
        Dim x = Math.Cos(lat1Rad) * Math.Sin(lat2Rad) - Math.Sin(lat1Rad) * Math.Cos(lat2Rad) * Math.Cos(deltaLonRad)

        Dim bearing = Math.Atan2(y, x) * 180 / Math.PI
        Return (bearing + 360) Mod 360
    End Function

    Public Overrides Function ToString() As String
        Return $"Lat: {Latitude:F6}, Lon: {Longitude:F6} @ {Timestamp:yyyy-MM-dd HH:mm:ss}"
    End Function
End Class
