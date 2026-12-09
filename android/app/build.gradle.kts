plugins { id("com.android.application") }
android {
    namespace = "com.defactomap.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.defactomap.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 4
        versionName = "0.4"
        // Dirección de la web publicada: gradle assembleRelease -Pweb=https://usuario.github.io/defactomap/
        buildConfigField("String", "WEB", "\"" + (project.findProperty("web") ?: "") + "\"")
    }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}
// Copia la web compilada (npm run build) dentro de la APK
val copiarWeb by tasks.registering(Sync::class) {
    from(rootProject.file("../dist"))
    into(layout.projectDirectory.dir("src/main/assets"))
}
tasks.named("preBuild") { dependsOn(copiarWeb) }
