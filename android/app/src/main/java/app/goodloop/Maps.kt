package app.goodloop

import android.content.Context
import android.view.MotionEvent
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.osmdroid.config.Configuration
import org.osmdroid.events.MapEventsReceiver
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.CopyrightOverlay
import org.osmdroid.views.overlay.MapEventsOverlay
import org.osmdroid.views.overlay.Marker
import java.io.File

private fun configureMaps(context: Context) = Configuration.getInstance().run {
    userAgentValue = context.packageName
    osmdroidBasePath = File(context.cacheDir, "osm")
    osmdroidTileCache = File(context.cacheDir, "osm/tiles")
}

/** An OpenStreetMap view, like the website's. With [onPick] set, tapping moves the pin. */
@Composable
fun MapBox(lat: Double, lng: Double, onPick: ((Double, Double) -> Unit)? = null) {
    val context = LocalContext.current
    val pick = rememberUpdatedState(onPick)
    val map = remember {
        configureMaps(context)
        MapView(context).apply {
            setTileSource(TileSourceFactory.MAPNIK)
            setMultiTouchControls(true)
            controller.setZoom(15.0)
            controller.setCenter(GeoPoint(lat, lng))
            // Let the map, not the surrounding list, handle drags that start on it.
            setOnTouchListener { view, event ->
                if (event.actionMasked == MotionEvent.ACTION_DOWN) view.parent?.requestDisallowInterceptTouchEvent(true)
                false
            }
        }
    }
    DisposableEffect(map) {
        map.onResume()
        onDispose { map.onPause() }
    }
    AndroidView(
        factory = { map },
        modifier = Modifier.fillMaxWidth().height(220.dp).clipToBounds(),
        update = { view ->
            view.overlays.clear()
            view.overlays.add(CopyrightOverlay(context))
            if (onPick != null) view.overlays.add(MapEventsOverlay(object : MapEventsReceiver {
                override fun singleTapConfirmedHelper(p: GeoPoint): Boolean {
                    pick.value?.invoke(p.latitude, p.longitude)
                    return true
                }

                override fun longPressHelper(p: GeoPoint) = false
            }))
            view.overlays.add(Marker(view).apply {
                position = GeoPoint(lat, lng)
                setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
                icon = context.getDrawable(R.drawable.map_pin)
                setInfoWindow(null)
                // A tap on the pin itself chooses the spot it already marks.
                setOnMarkerClickListener { _, _ -> pick.value?.invoke(lat, lng); true }
            })
            view.invalidate()
        },
    )
}

class Pin(val lat: Double, val lng: Double, val title: String, val onTap: () -> Unit)

/** Several events on one map; tapping a pin opens that event. */
@Composable
fun PinsMap(pins: List<Pin>, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val map = remember {
        configureMaps(context)
        MapView(context).apply {
            setTileSource(TileSourceFactory.MAPNIK)
            setMultiTouchControls(true)
        }
    }
    DisposableEffect(map) {
        map.onResume()
        onDispose { map.onPause() }
    }
    AndroidView(
        factory = { map },
        modifier = modifier.clipToBounds(),
        update = { view ->
            view.overlays.clear()
            view.overlays.add(CopyrightOverlay(context))
            pins.forEach { pin ->
                view.overlays.add(Marker(view).apply {
                    position = GeoPoint(pin.lat, pin.lng)
                    setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
                    icon = context.getDrawable(R.drawable.map_pin)
                    title = pin.title
                    setInfoWindow(null)
                    setOnMarkerClickListener { _, _ -> pin.onTap(); true }
                })
            }
            if (pins.isNotEmpty()) {
                view.controller.setZoom(11.0)
                view.controller.setCenter(GeoPoint(pins.map { it.lat }.average(), pins.map { it.lng }.average()))
            }
            view.invalidate()
        },
    )
}
