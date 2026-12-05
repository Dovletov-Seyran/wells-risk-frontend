#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{net::Ipv4Addr, time::Duration};

use serde_json::Value;
use tauri::State;
use tauri_plugin_http::reqwest::{redirect, Client, Url};

struct CriterionCatalog {
    client: Client,
    url: Url,
}

#[tauri::command]
async fn get_criterion_catalog(catalog: State<'_, CriterionCatalog>) -> Result<Value, String> {
    let response = catalog
        .client
        .get(catalog.url.clone())
        .send()
        .await
        .and_then(|response| response.error_for_status())
        .map_err(|error| error.to_string())?;
    let document = response.bytes().await.map_err(|error| error.to_string())?;
    serde_json::from_slice(&document).map_err(|error| error.to_string())
}

fn main() {
    let server: Value = serde_json::from_str(include_str!("../server.json"))
        .expect("не удалось прочитать server.json");
    let origin = Url::parse(server["apiOrigin"].as_str().expect("укажите apiOrigin"))
        .expect("некорректный apiOrigin");
    let ip = origin
        .host_str()
        .and_then(|host| host.parse::<Ipv4Addr>().ok())
        .expect("укажите IPv4-адрес локальной сети");
    assert!(
        origin.scheme() == "http" && ip.is_private(),
        "нужен HTTP-адрес локальной сети"
    );

    let catalog = CriterionCatalog {
        client: Client::builder()
            .timeout(Duration::from_secs(10))
            .redirect(redirect::Policy::none())
            .build()
            .expect("не удалось создать HTTP-клиент"),
        url: origin
            .join("/api/criteria/catalog")
            .expect("некорректный URL каталога"),
    };

    tauri::Builder::default()
        .manage(catalog)
        .invoke_handler(tauri::generate_handler![get_criterion_catalog])
        .run(tauri::generate_context!())
        .expect("не удалось запустить приложение");
}
